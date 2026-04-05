// routes/noticesRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const Notice = require("../models/Notice");

// GET /api/notices - Get all notices (filtered by role)
router.get("/", protect, async (req, res) => {
  try {
    const filter = { is_active: true };
    
    // Students only see notices targeted to them or 'all'
    if (req.user.role === "student") {
      filter.$or = [{ target_role: "all" }, { target_role: "student" }];
    }
    
    // Wardens see notices for wardens or all
    if (req.user.role === "warden") {
      filter.$or = [{ target_role: "all" }, { target_role: "warden" }];
    }
    
    // Check expiration
    filter.$or = filter.$or || [];
    filter.$or.push({ expires_at: null }, { expires_at: { $gt: new Date() } });
    
    const notices = await Notice.find(filter)
      .populate({ path: "created_by", select: "name role", strictPopulate: false })
      .sort({ pinned: -1, createdAt: -1 });
    
    res.json({ success: true, data: notices });
  } catch (err) {
    console.error('[GET /api/notices]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/notices - Create notice (admin + warden)
router.post("/", protect, authorize("admin", "warden"), async (req, res) => {
  try {
    const { title, message, body, target_role, targetRole, pinned, isPinned, expires_at, expiresAt } = req.body;
    
    if (!title || (!message && !body)) {
      return res.status(400).json({ success: false, message: "Title and message are required" });
    }
    
    const notice = await Notice.create({
      title,
      message: message || body,
      target_role: target_role || targetRole || "all",
      pinned: pinned || isPinned || false,
      expires_at: expires_at || expiresAt || null,
      created_by: req.user._id,
      is_active: true,
    });
    
    res.status(201).json({ success: true, message: "Notice posted", data: notice });
  } catch (err) {
    console.error('[POST /api/notices]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/notices/:id - Get single notice
router.get("/:id", protect, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id)
      .populate({ path: "created_by", select: "name role", strictPopulate: false });
    
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }
    
    res.json({ success: true, data: notice });
  } catch (err) {
    console.error('[GET /api/notices/:id]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/notices/:id - Update notice
router.put("/:id", protect, authorize("admin", "warden"), async (req, res) => {
  try {
    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }
    
    res.json({ success: true, message: "Notice updated", data: notice });
  } catch (err) {
    console.error('[PUT /api/notices/:id]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/notices/:id - Delete notice
router.delete("/:id", protect, authorize("admin", "warden"), async (req, res) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);
    
    if (!notice) {
      return res.status(404).json({ success: false, message: "Notice not found" });
    }
    
    res.json({ success: true, message: "Notice deleted" });
  } catch (err) {
    console.error('[DELETE /api/notices/:id]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/notices/:id/read - Mark notice as read (student)
router.patch("/:id/read", protect, async (req, res) => {
  try {
    // Add read tracking if needed
    res.json({ success: true, message: "Notice marked as read" });
  } catch (err) {
    console.error('[PATCH /api/notices/:id/read]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
