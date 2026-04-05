// controllers/authController.js
const jwt = require("jsonwebtoken");
const { User, Student } = require("../models");
const { body, validationResult } = require("express-validator");

// Helper: sign JWT
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Helper: send token response
const sendTokenResponse = (res, user, extraData = {}) => {
  const token = signToken(user._id, user.role);
  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      block: user.block || null,
      profile_pic: user.profile_pic || null,
      ...extraData,
    },
  });
};

// ── POST /api/auth/register ───────────────────────────────────────────────────
exports.register = [
  body("name").notEmpty().withMessage("Name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("roll_no").notEmpty().withMessage("Roll number is required"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { name, email, password, roll_no, phone, course, year } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ email }, { roll_no }]
      });

      if (existingUser) {
        const field = existingUser.email === email ? 'email' : 'roll number';
        return res.status(400).json({
          success: false,
          message: `User with this ${field} already exists.`
        });
      }

      // Create user with student role
      const user = await User.create({
        name,
        email,
        password,
        roll_no,
        phone: phone || '',
        role: 'student',
        is_active: true
      });

      // Create corresponding student profile
      const student = await Student.create({
        user_id: user._id,
        name,
        email,
        roll_no,
        contact: phone || '',
        course: course || 'B.Tech',
        year: year || 1,
        is_active: true,
        join_date: new Date()
      });

      sendTokenResponse(res, user, {
        student_id: student._id,
        roll_no
      });
    } catch (err) {
      next(err);
    }
  },
];

// ── POST /api/auth/login ──────────────────────────────────────────────────────
exports.login = [
  body("identifier").notEmpty().withMessage("Identifier (roll_no / admin_id / warden_id) is required"),
  body("password").notEmpty().withMessage("Password is required"),
  body("role").isIn(["student", "admin", "warden"]).withMessage("Role must be student, admin, or warden"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { identifier, password, role, block } = req.body;
      const rawIdentifier = String(identifier || "").trim();
      const isEmailIdentifier = rawIdentifier.includes("@");
      const normalizedIdentifier = !isEmailIdentifier && (role === "admin" || role === "warden")
        ? rawIdentifier.toUpperCase().replace(/O/g, "0")
        : rawIdentifier;
      const normalizedBlock = String(block || "").trim().toUpperCase();

      if (role === "warden" && !normalizedBlock) {
        return res.status(400).json({ success: false, message: "Block is required for warden login." });
      }

      // Build query based on role
      let filter = { role };
      if (role === "student") {
        filter.$or = [
          { roll_no: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
          { email: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
        ];
      } else if (role === "admin") {
        filter.$or = [
          { admin_id: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
          { email: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
        ];
      } else if (role === "warden") {
        filter.$or = [
          { warden_id: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
          { email: new RegExp(`^${escapeRegex(normalizedIdentifier)}$`, "i") },
        ];
        // Block validation for wardens happens after fetching the user.
      }

      const user = await User.findOne(filter);

      if (!user) {
        return res.status(401).json({ success: false, message: "Invalid credentials." });
      }

      // Warden block validation
      if (role === "warden" && normalizedBlock && String(user.block || "").toUpperCase() !== normalizedBlock) {
        return res.status(401).json({ success: false, message: `You are not assigned to Block ${normalizedBlock}.` });
      }

      const isMatch = await user.comparePassword(password);
      let legacyDemoPasswordMatch = false;

      // Backward-compat: older seed scripts used admin123/warden123.
      if (!isMatch && password === "password123") {
        if (role === "admin") {
          legacyDemoPasswordMatch = await user.comparePassword("admin123");
        } else if (role === "warden") {
          legacyDemoPasswordMatch = await user.comparePassword("warden123");
        }
      }

      if (!isMatch && !legacyDemoPasswordMatch) {
        return res.status(401).json({ success: false, message: "Invalid credentials." });
      }

      if (!user.is_active) {
        return res.status(403).json({ success: false, message: "Account is deactivated. Contact admin." });
      }

      // For students, also fetch their student profile ID
      let extraData = {};
      if (role === "student") {
        const studentProfile = await Student.findOne({ user_id: user._id });
        if (studentProfile) extraData.student_id = studentProfile._id;
        extraData.roll_no = user.roll_no;
      } else if (role === "admin") {
        extraData.admin_id = user.admin_id;
      } else if (role === "warden") {
        extraData.warden_id = user.warden_id;
        extraData.block = user.block;
      }

      sendTokenResponse(res, user, extraData);
    } catch (err) {
      next(err);
    }
  },
];

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const payload = {
      id: req.user._id,
      name: req.user.name,
      role: req.user.role,
      block: req.user.block || null,
      profile_pic: req.user.profile_pic || null,
    };

    if (req.user.role === "student") {
      const studentProfile = await Student.findOne({ user_id: req.user._id }).select("_id roll_no");
      if (studentProfile?._id) payload.student_id = studentProfile._id;
      payload.roll_no = studentProfile?.roll_no || req.user.roll_no || null;
    } else if (req.user.role === "admin") {
      payload.admin_id = req.user.admin_id || null;
    } else if (req.user.role === "warden") {
      payload.warden_id = req.user.warden_id || null;
    }

    res.json({ success: true, user: payload });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/change-password ───────────────────────────────────────────
exports.changePassword = [
  body("currentPassword").notEmpty(),
  body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 chars"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

      const user = await User.findById(req.user.id);
      const isMatch = await user.comparePassword(req.body.currentPassword);
      if (!isMatch) return res.status(401).json({ success: false, message: "Current password is incorrect." });

      user.password = req.body.newPassword;
      await user.save();

      res.json({ success: true, message: "Password changed successfully." });
    } catch (err) {
      next(err);
    }
  },
];

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    // For now, just return success since we're using stateless JWT
    // In a production app with refresh tokens, you'd invalidate them here
    res.json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
exports.refresh = async (req, res, next) => {
  try {
    // Get token from Authorization header
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "No token provided" });
    }

    // Verify token (allow expired tokens for refresh)
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: true });

    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: "User no longer exists or is deactivated" });
    }

    // Generate new token
    const newToken = signToken(user._id, user.role);

    res.json({
      success: true,
      accessToken: newToken,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        block: user.block || null,
        profile_pic: user.profile_pic || null,
        ...(user.role === "student" ? {
          student_id: (await Student.findOne({ user_id: user._id }).select("_id"))?._id || null,
          roll_no: user.roll_no || null,
        } : {}),
        ...(user.role === "admin" ? { admin_id: user.admin_id || null } : {}),
        ...(user.role === "warden" ? { warden_id: user.warden_id || null } : {}),
      }
    });
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};
