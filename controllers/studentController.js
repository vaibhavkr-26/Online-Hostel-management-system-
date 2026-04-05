// controllers/studentController.js
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");
const { Student, Room, Fee, Complaint, GatePass, Attendance, Notice, User, Notification } = require("../models");

// ── Helper: get student record from logged-in user ────────────────────────────
const getStudentByUserId = async (userId) => {
  const student = await Student.findOne({ user_id: userId })
    .populate({ path: "room_id", strictPopulate: false });
  if (!student) throw Object.assign(new Error("Student profile not found."), { statusCode: 404 });
  return student;
};

// ── GET /api/student/dashboard ────────────────────────────────────────────────
exports.getDashboard = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);

    // Latest fee
    const latestFee = await Fee.findOne({ student_id: student._id }).sort({ due_date: -1 });

    // Open complaints count
    const openComplaints = await Complaint.countDocuments({
      student_id: student._id,
      status: { $ne: "resolved" },
    });

    // Pending gate passes count
    const pendingPasses = await GatePass.countDocuments({
      student_id: student._id,
      status: "pending",
    });

    // Attendance this month
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const totalDays = now.getDate();
    const presentDays = await Attendance.countDocuments({
      student_id: student._id,
      date: { $gte: firstDay },
      status: { $in: ["present", "late"] },
    });

    // Latest notices
    const notices = await Notice.find({
      is_active: true,
      $or: [{ expires_at: { $gt: new Date() } }, { expires_at: null }],
    })
      .sort({ created_at: -1 })
      .limit(5)
      .populate({ path: "created_by", select: "name role", strictPopulate: false });

    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.name,
          roll_no: student.roll_no,
          course: student.course,
          year: student.year,
          contact: student.contact,
          email: student.email,
          profile_pic: student.profile_pic,
          join_date: student.join_date,
        },
        room: student.room_id || null,
        roomNumber: student.room_id?.room_number || null,
        fee_status: latestFee
          ? {
            total: latestFee.total_amount,
            paid: latestFee.paid_amount,
            status: latestFee.status,
            due_date: latestFee.due_date,
            month: latestFee.month,
          }
          : null,
        feeStatus: latestFee?.status || "unpaid",
        activeComplaint: openComplaints > 0,
        gatePassStatus: pendingPasses > 0 ? "pending" : "none",
        stats: {
          open_complaints: openComplaints,
          pending_gate_passes: pendingPasses,
          attendance_percentage:
            totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
        },
        notices,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/notices ──────────────────────────────────────────────────
exports.getNotices = async (req, res, next) => {
  try {
    const notices = await Notice.find({
      is_active: true,
      $and: [
        {
          $or: [{ target_role: "all" }, { target_role: "student" }],
        },
        {
          $or: [{ expires_at: { $gt: new Date() } }, { expires_at: null }],
        },
      ],
    })
      .sort({ pinned: -1, created_at: -1 })
      .populate({ path: "created_by", select: "name", strictPopulate: false });
    res.json({ success: true, data: notices });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/notifications ────────────────────────────────────────────
exports.getNotifications = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const notifications = await Notification.find({ student_id: student._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: notifications });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/room ─────────────────────────────────────────────────────
exports.getRoom = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    if (!student.room_id) {
      return res.json({ success: true, data: null, message: "No room assigned yet." });
    }

    const room = await Room.findById(student.room_id).populate({
      path: "students",
      match: { is_active: true },
      select: "id name roll_no course",
    });

    res.json({ success: true, data: room });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/fees ─────────────────────────────────────────────────────
exports.getFees = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const fees = await Fee.find({ student_id: student._id }).sort({ due_date: -1 });

    const totalDue = fees.reduce(
      (sum, f) => sum + (parseFloat(f.total_amount) - parseFloat(f.paid_amount)),
      0
    );

    res.json({ success: true, data: fees, totalDue });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/student/fees/:id/pay-dummy ─────────────────────────────────────
exports.payFeeDummy = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const fee = await Fee.findOne({ _id: req.params.id, student_id: student._id });

    if (!fee) {
      return res.status(404).json({ success: false, message: "Fee record not found." });
    }

    const totalWithFine = Number(fee.total_amount || 0) + Number(fee.late_fine || 0);
    const currentPaid = Number(fee.paid_amount || 0);
    const outstanding = Math.max(totalWithFine - currentPaid, 0);

    if (outstanding <= 0) {
      return res.status(400).json({ success: false, message: "This fee is already fully paid." });
    }

    const requestedAmount = Number(req.body?.amount || 0);
    const payAmount = requestedAmount > 0 ? Math.min(requestedAmount, outstanding) : outstanding;

    fee.paid_amount = currentPaid + payAmount;
    fee.payment_method = req.body?.payment_method || "online";
    fee.payment_date = new Date();
    fee.transaction_id = `DUMMY-${Date.now()}-${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`;
    fee.status = fee.paid_amount >= totalWithFine ? "paid" : "partial";
    if (fee.status === "paid") {
      fee.remarks = `${fee.remarks ? `${fee.remarks} | ` : ""}Paid using dummy payment flow`;
    }

    await fee.save();

    req.app.get("io")?.to(`student_${student._id}`).emit("dataUpdated", {
      type: "fee_paid_dummy",
      fee_id: fee._id,
      status: fee.status,
    });

    return res.json({
      success: true,
      message: fee.status === "paid" ? "Dummy payment completed." : "Dummy partial payment completed.",
      data: fee,
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/student/complaint ───────────────────────────────────────────────
exports.raiseComplaint = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const { category, subject, description, priority } = req.body;

    if (!category || !subject || !description) {
      return res.status(400).json({ success: false, message: "category, subject, and description are required." });
    }

    const complaint = await Complaint.create({
      student_id: student._id,
      category,
      subject,
      description,
      priority: priority || "medium",
      attachment: req.file ? `/uploads/${req.file.filename}` : null,
    });

    // Emit real-time event to admin(s)
    const io = req.app.get("io");
    io.to("admin_room").emit("newComplaint", {
      complaint_id: complaint._id,
      student_name: student.name,
      roll_no: student.roll_no,
      category,
      subject,
      priority: complaint.priority,
      created_at: complaint.createdAt,
    });

    res.status(201).json({ success: true, message: "Complaint raised successfully.", data: complaint });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/complaints ───────────────────────────────────────────────
exports.getComplaints = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const complaints = await Complaint.find({ student_id: student._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: complaints });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/student/gatepass ────────────────────────────────────────────────
exports.requestGatePass = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const { destination, reason, departure_time, return_time, pass_type } = req.body;

    if (!destination || !reason || !departure_time || !return_time) {
      return res.status(400).json({ success: false, message: "All gate pass fields are required." });
    }

    const dTime = new Date(departure_time);
    const rTime = new Date(return_time);

    // Allow a 10-minute grace period to prevent false-positives when users select the current minute
    const bufferTime = new Date(Date.now() - 10 * 60000);

    if (dTime < bufferTime) {
      return res.status(400).json({ success: false, message: "Departure time cannot be in the past." });
    }
    if (rTime <= dTime) {
      return res.status(400).json({ success: false, message: "Return time must be after departure time." });
    }

    const gatePass = await GatePass.create({
      student_id: student._id,
      destination,
      reason,
      departure_time: new Date(departure_time),
      return_time: new Date(return_time),
      pass_type: pass_type || "day",
      status: "pending",
    });

    // Notify warden(s) in real-time
    const io = req.app.get("io");
    const wardenRoom = student.room_id ? `warden_${student.room_id.block}` : "warden_room";
    io.to(wardenRoom).to("warden_room").emit("newGatePassRequest", {
      gate_pass_id: gatePass._id,
      student_name: student.name,
      roll_no: student.roll_no,
      destination,
      departure_time,
      return_time,
      pass_type: gatePass.pass_type,
      created_at: gatePass.createdAt,
    });

    res.status(201).json({ success: true, message: "Gate pass request submitted.", data: gatePass });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/gatepasses ───────────────────────────────────────────────
exports.getGatePasses = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const passes = await GatePass.find({
      student_id: student._id,
      status: { $ne: "expired" },
    })
      .sort({ createdAt: -1 })
      .populate({ path: "approved_by", select: "name", strictPopulate: false });
    res.json({ success: true, data: passes });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/student/upload-photo ────────────────────────────────────────────
exports.uploadPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded." });
    }

    const filePath = `/uploads/${req.file.filename}`;

    // Update both student and user records
    const student = await getStudentByUserId(req.user.id);
    await Student.updateOne({ _id: student._id }, { profile_pic: filePath });
    await User.updateOne({ _id: req.user.id }, { profile_pic: filePath });

    res.json({ success: true, message: "Profile photo updated.", profile_pic: filePath });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/attendance ───────────────────────────────────────────────
exports.getAttendance = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    const { month, year } = req.query;

    let filter = { student_id: student._id };
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      filter.date = { $gte: start, $lte: end };
    }

    const attendance = await Attendance.find(filter).sort({ date: -1 });
    const present = attendance.filter((a) => ["present", "late"].includes(a.status)).length;
    const absent = attendance.filter((a) => a.status === "absent").length;

    res.json({
      success: true,
      data: attendance,
      summary: { total: attendance.length, present, absent, percentage: attendance.length ? Math.round((present / attendance.length) * 100) : 0 },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/idcard ───────────────────────────────────────────────────
exports.getIdCard = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    res.json({
      success: true,
      data: {
        name: student.name,
        roll_no: student.roll_no,
        course: student.course,
        year: student.year,
        room: student.room_id ? `${student.room_id.block}-${student.room_id.room_number}` : "Not Assigned",
        contact: student.contact,
        profile_pic: student.profile_pic,
        join_date: student.join_date,
        hostel: "HOSTILERZ",
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/profile ──────────────────────────────────────────────────
exports.getProfile = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);
    res.json({
      success: true,
      data: {
        name: student.name,
        email: student.email,
        roll_no: student.roll_no,
        contact: student.contact,
        course: student.course,
        year: student.year,
        parent_name: student.parent_name,
        parent_contact: student.parent_contact,
        address: student.address,
        profile_pic: student.profile_pic,
        room: student.room_id ? {
          roomNumber: student.room_id.room_number,
          block: student.room_id.block,
          floor: student.room_id.floor
        } : null,
        join_date: student.join_date
      }
    });
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/student/profile ──────────────────────────────────────────────────
exports.updateProfile = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);

    const allowedFields = ['contact', 'parent_name', 'parent_contact', 'address'];
    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const updatedStudent = await Student.findByIdAndUpdate(
      student._id,
      updates,
      { new: true, runValidators: true }
    ).populate({ path: 'room_id', select: 'room_number block floor', strictPopulate: false });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedStudent
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/student/profile/password ───────────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const bcrypt = require("bcryptjs");
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required"
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters"
      });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/student/gatepasses/:id ────────────────────────────────────────
exports.cancelGatePass = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);

    const gatePass = await GatePass.findOne({
      _id: req.params.id,
      student_id: student._id,
      status: 'pending'
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: "Gate pass not found or cannot be cancelled"
      });
    }

    gatePass.status = 'cancelled';
    await gatePass.save();

    res.json({ success: true, message: "Gate pass cancelled" });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/student/notices/:id/read ───────────────────────────────────────
exports.markNoticeRead = async (req, res, next) => {
  try {
    const student = await getStudentByUserId(req.user.id);

    // Add student to readBy array if not already present
    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: student._id } },
      { new: true }
    );

    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }

    res.json({ success: true, message: "Notice marked as read" });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/student/mess-menu ────────────────────────────────────────────────
exports.getMessMenu = async (req, res, next) => {
  try {
    const { MessMenu } = require("../models");
    const today = new Date();
    const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][today.getDay()];

    // Try to get current week's menu
    const menu = await MessMenu.findOne({
      isActive: true
    }).sort({ createdAt: -1 });

    if (menu) {
      res.json({
        success: true,
        data: {
          menu: menu.weeklyMenu,
          today: dayOfWeek,
          todayMenu: menu.weeklyMenu?.[dayOfWeek]
        }
      });
    } else {
      // Return default menu structure
      const defaultMenu = {
        monday: { breakfast: 'Idli, Sambar', lunch: 'Rice, Dal, Sabzi', dinner: 'Roti, Paneer' },
        tuesday: { breakfast: 'Poha', lunch: 'Rice, Rajma', dinner: 'Roti, Dal Fry' },
        wednesday: { breakfast: 'Paratha', lunch: 'Rice, Chole', dinner: 'Roti, Mix Veg' },
        thursday: { breakfast: 'Dosa', lunch: 'Rice, Sambar', dinner: 'Roti, Dal Tadka' },
        friday: { breakfast: 'Upma', lunch: 'Biryani', dinner: 'Roti, Paneer Butter' },
        saturday: { breakfast: 'Puri Bhaji', lunch: 'Rice, Dal', dinner: 'Fried Rice, Manchurian' },
        sunday: { breakfast: 'Chole Bhature', lunch: 'Special Thali', dinner: 'Roti, Chicken/Paneer' }
      };
      res.json({
        success: true,
        data: {
          menu: defaultMenu,
          today: dayOfWeek,
          todayMenu: defaultMenu[dayOfWeek]
        }
      });
    }
  } catch (err) {
    next(err);
  }
};
