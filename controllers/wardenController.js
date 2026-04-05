// controllers/wardenController.js
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");
const { Student, Room, GatePass, Attendance, Visitor, User, Fee } = require("../models");
const { body, validationResult } = require("express-validator");

// ── Helper: get block of the logged-in warden ─────────────────────────────────
const getWardenBlock = (req) => req.user.block;

// ── GET /api/warden/profile ──────────────────────────────────────────────────
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("name email phone role warden_id block profile_pic createdAt is_active");
    if (!user || !user.is_active) {
      return res.status(404).json({ success: false, message: "Warden profile not found." });
    }

    const studentCount = await Student.countDocuments({
      room_id: { $in: await Room.find({ block: user.block }, { _id: 1 }).lean().then((rooms) => rooms.map((room) => room._id)) },
      is_active: true,
    });

    res.json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        block: user.block,
        studentsCount: studentCount,
        joinedAt: user.createdAt,
        wardenId: user.warden_id,
        profile_pic: user.profile_pic,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/warden/profile/password ───────────────────────────────────────
exports.changePassword = [
  body("oldPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword").isLength({ min: 6 }).withMessage("New password must be at least 6 characters"),

  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: "Warden profile not found." });
      }

      const isMatch = await user.comparePassword(req.body.oldPassword);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: "Current password is incorrect." });
      }

      user.password = req.body.newPassword;
      await user.save();

      res.json({ success: true, message: "Password changed successfully." });
    } catch (err) {
      next(err);
    }
  },
];

// ── GET /api/warden/overview ──────────────────────────────────────────────────
exports.getOverview = async (req, res, next) => {
  try {
    const block = getWardenBlock(req);

    // All rooms in this warden's block
    const rooms = await Room.find({ block }).populate({
      path: "students",
      match: { is_active: true },
      select: "id name roll_no contact",
    }).sort({ room_number: 1 });

    const studentIds = rooms.flatMap((r) => r.students.map((s) => s._id));

    // Today's attendance summary for this block
    const today = new Date().toISOString().slice(0, 10);
    const attendanceToday = await Attendance.find({
      student_id: { $in: studentIds },
      date: today,
    });

    const presentCount = attendanceToday.filter((a) => ["present", "late"].includes(a.status)).length;
    const absentCount = attendanceToday.filter((a) => a.status === "absent").length;

    // Pending gate passes for this block
    const pendingPasses = await GatePass.countDocuments({
      status: "pending",
      student_id: { $in: studentIds },
    });

    // Visitors currently inside
    const activeVisitors = await Visitor.countDocuments({
      student_id: { $in: studentIds },
      check_out: null,
    });

    res.json({
      success: true,
      data: {
        block,
        rooms,
        stats: {
          total_students: studentIds.length,
          total_rooms: rooms.length,
          occupied_rooms: rooms.filter((r) => r.current_occupancy > 0).length,
          present_today: presentCount,
          absent_today: absentCount,
          attendance_marked: attendanceToday.length,
          pending_gate_passes: pendingPasses,
          active_visitors: activeVisitors,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/warden/gatepasses ────────────────────────────────────────────────
exports.getGatePasses = async (req, res, next) => {
  try {
    // Wardens can see all passes (global visibility for testing flow)
    const { status = "all", page = 1, limit = 50 } = req.query;

    const filter = {};
    if (status !== "all") {
      filter.status = status;
    } else {
      filter.status = { $ne: "expired" };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const count = await GatePass.countDocuments(filter);

    const rows = await GatePass.find(filter)
      .populate({
        path: "student_id",
        select: "name roll_no contact room_id",
        populate: {
          path: "room_id",
          select: "room_number block",
        },
      })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const normalizedRows = rows.map((pass) => {
      const row = pass.toObject ? pass.toObject() : pass;
      return {
        ...row,
        student: row.student || row.student_id?.name || 'Unknown',
        room: row.room || row.student_id?.room_id?.room_number || 'N/A',
        type: row.type || row.pass_type || 'day',
        fromDate: row.fromDate || row.departure_time || null,
        toDate: row.toDate || row.return_time || null,
        code: row.code || row.pass_code || row.qr_token || '',
      };
    });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const stats = normalizedRows.reduce(
      (acc, pass) => {
        const actionDate = new Date(pass.approved_at || pass.updatedAt || pass.createdAt || pass.created_at || 0);
        if (pass.status === "pending") acc.pending += 1;
        if (pass.status === "approved" && actionDate >= startOfToday) acc.approvedToday += 1;
        if (pass.status === "rejected" && actionDate >= startOfWeek) acc.rejectedWeek += 1;
        return acc;
      },
      { pending: 0, approvedToday: 0, rejectedWeek: 0 }
    );

    res.json({
      success: true,
      data: normalizedRows,
      stats,
      pagination: { total: count, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/warden/gatepass/approve ─────────────────────────────────────────
exports.approveGatePass = async (req, res, next) => {
  try {
    const { gate_pass_id, remarks } = req.body;
    if (!gate_pass_id) {
      return res.status(400).json({ success: false, message: "gate_pass_id is required." });
    }

    const pass = await GatePass.findById(gate_pass_id).populate({
      path: "student",
      select: "name roll_no",
    });
    if (!pass) return res.status(404).json({ success: false, message: "Gate pass not found." });
    if (pass.status !== "pending") {
      return res.status(400).json({ success: false, message: `Gate pass is already ${pass.status}.` });
    }

    // Generate QR code payload
    const qrToken = uuidv4();
    const qrPayload = JSON.stringify({
      pass_id: pass._id,
      student: pass.student.name,
      roll_no: pass.student.roll_no,
      destination: pass.destination,
      departure: pass.departure_time,
      return_by: pass.return_time,
      token: qrToken,
      approved_by: req.user.name,
    });

    // Generate QR as Data URL (PNG base64)
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      width: 300,
      margin: 2,
    });

    const updatedPass = await GatePass.findByIdAndUpdate(
      gate_pass_id,
      {
        status: "approved",
        approved_by: req.user.id,
        approved_at: new Date(),
        warden_remarks: remarks || "Approved",
        qr_code: qrDataUrl,
        qr_token: qrToken,
      },
      { new: true }
    );

    // Notify the student in real-time
    const io = req.app.get("io");
    io.to(`student_${pass.student_id}`).emit("gatePassApproved", {
      gate_pass_id: updatedPass._id,
      status: "approved",
      qr_code: qrDataUrl,
      approved_by: req.user.name,
      warden_remarks: remarks || "Approved",
    });

    // Notify admin
    io.to("admin_room").emit("dataUpdated", { type: "gatepass_approved", pass_id: updatedPass._id });

    res.json({
      success: true,
      message: "Gate pass approved and QR code generated.",
      data: { pass_id: updatedPass._id, qr_code: qrDataUrl, qr_token: qrToken },
    });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/warden/gatepass/reject ──────────────────────────────────────────
exports.rejectGatePass = async (req, res, next) => {
  try {
    const { gate_pass_id, remarks } = req.body;
    if (!gate_pass_id) {
      return res.status(400).json({ success: false, message: "gate_pass_id is required." });
    }

    const pass = await GatePass.findById(gate_pass_id);
    if (!pass) return res.status(404).json({ success: false, message: "Gate pass not found." });
    if (pass.status !== "pending") {
      return res.status(400).json({ success: false, message: `Gate pass is already ${pass.status}.` });
    }

    const updatedPass = await GatePass.findByIdAndUpdate(
      gate_pass_id,
      {
        status: "rejected",
        approved_by: req.user.id,
        approved_at: new Date(),
        warden_remarks: remarks || "Rejected by warden.",
      },
      { new: true }
    );

    // Notify student
    req.app.get("io").to(`student_${updatedPass.student_id}`).emit("gatePassRejected", {
      gate_pass_id: updatedPass._id,
      status: "rejected",
      warden_remarks: remarks || "Rejected by warden.",
    });

    const io = req.app.get("io");
    io?.to("warden_room").emit("dataUpdated", { type: "gatepass_rejected", pass_id: updatedPass._id });
    if (req.user?.block) {
      io?.to(`warden_${req.user.block}`).emit("dataUpdated", { type: "gatepass_rejected", pass_id: updatedPass._id });
    }

    res.json({ success: true, message: "Gate pass rejected.", data: updatedPass });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/warden/attendance ───────────────────────────────────────────────
exports.markAttendance = async (req, res, next) => {
  try {
    const { date, records } = req.body;
    // records: [{ student_id, status, remarks, check_in_time }]
    if (!date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: "date and records[] are required." });
    }

    const block = getWardenBlock(req);

    // Verify all students belong to warden's block
    const studentIds = records.map((r) => r.student_id);
    const validStudents = await Student.find({
      _id: { $in: studentIds },
      is_active: true,
    }).populate({
      path: "room_id",
      match: { block },
      select: "_id",
    });

    const validIds = new Set(validStudents.map((s) => s._id.toString()));

    const attendanceData = records
      .filter((r) => validIds.has(r.student_id.toString()))
      .map((r) => ({
        student_id: r.student_id,
        date,
        status: r.status,
        marked_by: req.user.id,
        remarks: r.remarks || null,
        check_in_time: r.check_in_time || null,
      }));

    // Upsert: update if exists for that date, insert otherwise using bulkWrite
    const bulkOps = attendanceData.map((record) => ({
      updateOne: {
        filter: {
          student_id: record.student_id,
          date: record.date,
        },
        update: { $set: record },
        upsert: true,
      },
    }));

    if (bulkOps.length > 0) {
      await Attendance.bulkWrite(bulkOps);
    }

    // Notify admin in real-time
    req.app.get("io").to("admin_room").emit("dataUpdated", {
      type: "attendance_marked",
      block,
      date,
      count: attendanceData.length,
    });

    res.json({
      success: true,
      message: `Attendance marked for ${attendanceData.length} students on ${date}.`,
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/warden/attendance ────────────────────────────────────────────────
exports.getAttendance = async (req, res, next) => {
  try {
    const block = getWardenBlock(req);
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().slice(0, 10);

    const rooms = await Room.find({ block }, { _id: 1 });
    const roomIds = rooms.map((r) => r._id);

    const students = await Student.find({
      room_id: { $in: roomIds },
      is_active: true,
    }, { _id: 1, name: 1, roll_no: 1 }).populate({
      path: "attendance",
      match: { date: targetDate },
      options: { lean: true },
    });

    res.json({ success: true, data: students, date: targetDate });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/warden/visitor ──────────────────────────────────────────────────
exports.addVisitor = async (req, res, next) => {
  try {
    const { student_id, visitor_name, relation, contact, purpose, id_proof_type } = req.body;
    if (!student_id || !visitor_name || !relation || !contact) {
      return res.status(400).json({ success: false, message: "student_id, visitor_name, relation, contact required." });
    }

    const visitor = await Visitor.create({
      student_id,
      visitor_name,
      relation,
      contact,
      purpose,
      id_proof_type,
      approved_by: req.user.id,
    });

    req.app.get("io").to("admin_room").emit("dataUpdated", { type: "visitor_added" });
    res.status(201).json({ success: true, message: "Visitor checked in.", data: visitor });
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/warden/visitor/:id/checkout ──────────────────────────────────────
exports.checkoutVisitor = async (req, res, next) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) return res.status(404).json({ success: false, message: "Visitor record not found." });
    if (visitor.check_out) return res.status(400).json({ success: false, message: "Visitor already checked out." });

    const updatedVisitor = await Visitor.findByIdAndUpdate(
      req.params.id,
      { check_out: new Date() },
      { new: true }
    );
    res.json({ success: true, message: "Visitor checked out.", data: updatedVisitor });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/warden/visitors ──────────────────────────────────────────────────
exports.getVisitors = async (req, res, next) => {
  try {
    const block = getWardenBlock(req);
    const { active_only } = req.query;

    const rooms = await Room.find({ block }, { _id: 1 });
    const roomIds = rooms.map((r) => r._id);
    const students = await Student.find({
      room_id: { $in: roomIds },
      is_active: true,
    }, { _id: 1 });
    const studentIds = students.map((s) => s._id);

    const filter = { student_id: { $in: studentIds } };
    if (active_only === "true") filter.check_out = null;

    const visitors = await Visitor.find(filter)
      .populate({
        path: "student",
        select: "name roll_no",
      })
      .sort({ check_in: -1 });

    res.json({ success: true, data: visitors });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/warden/students ──────────────────────────────────────────────────
exports.getBlockStudents = async (req, res, next) => {
  try {
    const { Complaint } = require("../models");
    const block = getWardenBlock(req);
    const rooms = await Room.find({ block }, { _id: 1 });
    const roomIds = rooms.map((r) => r._id);

    const students = await Student.find({
      room_id: { $in: roomIds },
      is_active: true,
    })
      .populate({
        path: "room_id",
        select: "room_number block",
      })
      .sort({ name: 1 })
      .lean();

    const studentIds = students.map((s) => s._id);

    // Keep issue badges in sync with latest student edits and assignments.
    const [issuesByStudent, latestFees] = await Promise.all([
      Complaint.aggregate([
        {
          $match: {
            student_id: { $in: studentIds },
            status: { $in: ["pending", "in_progress"] },
          },
        },
        { $group: { _id: "$student_id", count: { $sum: 1 } } },
      ]),
      Fee.find({ student_id: { $in: studentIds } })
        .sort({ createdAt: -1 })
        .select("student_id status")
        .lean(),
    ]);

    const issueCountMap = new Map(issuesByStudent.map((row) => [String(row._id), row.count]));
    const latestFeeStatusMap = new Map();
    for (const fee of latestFees) {
      const key = String(fee.student_id);
      if (!latestFeeStatusMap.has(key)) {
        latestFeeStatusMap.set(key, fee.status || "unpaid");
      }
    }

    const normalizedStudents = students.map((student) => ({
      ...student,
      rollNumber: student.roll_no || "N/A",
      phone: student.contact || "N/A",
      room: student.room_id?.room_number || "N/A",
      block: student.room_id?.block || "N/A",
      feeStatus: latestFeeStatusMap.get(String(student._id)) || "unpaid",
      issueCount: issueCountMap.get(String(student._id)) || 0,
    }));

    res.json({ success: true, data: normalizedStudents });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/warden/gatepasses/:id/approve ──────────────────────────────────
exports.approveGatePassById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { remarks } = req.body;

    const pass = await GatePass.findById(id).populate({
      path: "student",
      select: "name roll_no",
    });
    if (!pass) return res.status(404).json({ success: false, message: "Gate pass not found." });
    if (pass.status !== "pending") {
      return res.status(400).json({ success: false, message: `Gate pass is already ${pass.status}.` });
    }

    // Generate QR code payload
    const qrToken = uuidv4();
    const qrPayload = JSON.stringify({
      pass_id: pass._id,
      student: pass.student?.name,
      roll_no: pass.student?.roll_no,
      destination: pass.destination,
      departure: pass.departure_time,
      return_by: pass.return_time,
      token: qrToken,
      approved_by: req.user.name,
    });

    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      width: 300,
      margin: 2,
    });

    const updatedPass = await GatePass.findByIdAndUpdate(
      id,
      {
        status: "approved",
        approved_by: req.user.id,
        approved_at: new Date(),
        warden_remarks: remarks || "Approved",
        qr_code: qrDataUrl,
        qr_token: qrToken,
      },
      { new: true }
    );

    // Notify the student in real-time
    const io = req.app.get("io");
    io?.to(`student_${pass.student_id}`).emit("gatePassApproved", {
      gate_pass_id: updatedPass._id,
      status: "approved",
      qr_code: qrDataUrl,
      approved_by: req.user.name,
      warden_remarks: remarks || "Approved",
    });
    io?.to("warden_room").emit("dataUpdated", { type: "gatepass_approved", pass_id: updatedPass._id });
    if (req.user?.block) {
      io?.to(`warden_${req.user.block}`).emit("dataUpdated", { type: "gatepass_approved", pass_id: updatedPass._id });
    }

    res.json({
      success: true,
      message: "Gate pass approved and QR code generated.",
      data: updatedPass,
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/warden/gatepasses/:id/reject ───────────────────────────────────
exports.rejectGatePassById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { remarks, reason } = req.body;

    const pass = await GatePass.findById(id);
    if (!pass) return res.status(404).json({ success: false, message: "Gate pass not found." });
    if (pass.status !== "pending") {
      return res.status(400).json({ success: false, message: `Gate pass is already ${pass.status}.` });
    }

    const updatedPass = await GatePass.findByIdAndUpdate(
      id,
      {
        status: "rejected",
        approved_by: req.user.id,
        approved_at: new Date(),
        warden_remarks: remarks || reason || "Rejected by warden.",
      },
      { new: true }
    );

    // Notify student
    const io = req.app.get("io");
    io?.to(`student_${updatedPass.student_id}`).emit("gatePassRejected", {
      gate_pass_id: updatedPass._id,
      status: "rejected",
      warden_remarks: remarks || reason || "Rejected by warden.",
    });
    io?.to("warden_room").emit("dataUpdated", { type: "gatepass_rejected", pass_id: updatedPass._id });
    if (req.user?.block) {
      io?.to(`warden_${req.user.block}`).emit("dataUpdated", { type: "gatepass_rejected", pass_id: updatedPass._id });
    }

    res.json({ success: true, message: "Gate pass rejected.", data: updatedPass });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/warden/issues ────────────────────────────────────────────────────
exports.getIssues = async (req, res, next) => {
  try {
    const { Complaint } = require("../models");
    const block = getWardenBlock(req);
    const { status, priority } = req.query;

    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;

    const issues = await Complaint.find(filter)
      .populate({
        path: 'student_id',
        select: 'name roll_no room_id',
        populate: {
          path: 'room_id',
          select: 'room_number block',
        },
        strictPopulate: false,
      })
      .sort({ createdAt: -1 });

    const rows = issues.map((issue) => {
      const row = issue.toObject ? issue.toObject() : issue;
      return {
        ...row,
        student: row.student_id?.name || row.student || 'Unknown',
        room: row.student_id?.room_id?.room_number || row.room_number || 'N/A',
        date: row.createdAt || row.created_at,
      };
    });

    res.json({ success: true, data: rows, issues: rows });
  } catch (err) {
    console.error('[GET /warden/issues]', err.message);
    next(err);
  }
};

// ── PATCH /api/warden/issues/:id/status ───────────────────────────────────────
exports.updateIssueStatus = async (req, res, next) => {
  try {
    const { Complaint } = require("../models");
    const { status, response } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: "Status is required" });
    }

    const updateData = {
      status,
      ...(response && { response }),
      ...(status === 'resolved' && { resolved_at: new Date() })
    };
    if (status === 'resolved') {
      updateData.resolved_by = req.user.id;
    } else if (status) {
      updateData.resolved_by = null;
    }

    const issue = await Complaint.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate({ path: 'student_id', select: 'name room_number', strictPopulate: false })
      .populate({ path: 'resolved_by', select: 'name role', strictPopulate: false });

    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue not found" });
    }

    const io = req.app.get("io");
    const realtimePayload = {
      type: "complaint_updated",
      complaint_id: issue._id,
      status: issue.status,
      response: issue.response || "",
    };

    // Student-facing status update.
    if (issue.student_id?._id) {
      io?.to(`student_${issue.student_id._id}`).emit("complaintUpdated", {
        complaint_id: issue._id,
        status: issue.status,
      });
      io?.to(`student_${issue.student_id._id}`).emit("dataUpdated", realtimePayload);
    }

    // Refresh admin + all wardens.
    io?.to("admin_room").emit("dataUpdated", realtimePayload);
    io?.to("warden_room").emit("dataUpdated", realtimePayload);
    if (req.user?.block) {
      io?.to(`warden_${req.user.block}`).emit("dataUpdated", realtimePayload);
    }

    res.json({ success: true, message: `Issue ${status}`, data: issue, issue });
  } catch (err) {
    console.error('[PATCH /warden/issues/:id/status]', err.message);
    next(err);
  }
};

// ── PATCH /api/warden/issues/:id/response ─────────────────────────────────────
exports.respondToIssue = async (req, res, next) => {
  try {
    const { Complaint } = require("../models");
    const { response, status } = req.body;

    if (!response) {
      return res.status(400).json({ success: false, message: "Response is required" });
    }

    const updateData = {
      response,
      admin_remarks: response,
    };

    if (status) {
      updateData.status = status;
      if (status === 'resolved') {
        updateData.resolved_at = new Date();
        updateData.resolved_by = req.user.id;
      } else {
        updateData.resolved_by = null;
      }
    }

    const issue = await Complaint.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate({ path: 'student_id', select: 'name room_number', strictPopulate: false })
      .populate({ path: 'resolved_by', select: 'name role', strictPopulate: false });

    if (!issue) {
      return res.status(404).json({ success: false, message: "Issue not found" });
    }

    const io = req.app.get("io");
    const realtimePayload = {
      type: "complaint_updated",
      complaint_id: issue._id,
      status: issue.status,
      response: issue.response || "",
    };

    if (issue.student_id?._id) {
      io?.to(`student_${issue.student_id._id}`).emit("complaintUpdated", {
        complaint_id: issue._id,
        status: issue.status,
      });
      io?.to(`student_${issue.student_id._id}`).emit("dataUpdated", realtimePayload);
    }

    io?.to("admin_room").emit("dataUpdated", realtimePayload);
    io?.to("warden_room").emit("dataUpdated", realtimePayload);
    if (req.user?.block) {
      io?.to(`warden_${req.user.block}`).emit("dataUpdated", realtimePayload);
    }

    res.json({ success: true, message: "Response added to issue", data: issue, issue });
  } catch (err) {
    console.error('[PATCH /warden/issues/:id/response]', err.message);
    next(err);
  }
};

// ── GET /api/warden/notices ───────────────────────────────────────────────────
exports.getNotices = async (req, res, next) => {
  try {
    const { Notice } = require("../models");
    const notices = await Notice.find()
      .populate({ path: 'created_by', select: 'name', strictPopulate: false })
      .sort({ createdAt: -1 });
    res.json({ success: true, data: notices });
  } catch (err) {
    console.error('[GET /warden/notices]', err.message);
    next(err);
  }
};

// ── POST /api/warden/notices ──────────────────────────────────────────────────
exports.postNotice = async (req, res, next) => {
  try {
    const { Notice } = require("../models");
    const { title, content, category, priority, targetAudience } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: "Title and content are required" });
    }

    const notice = await Notice.create({
      title,
      content,
      category: category || 'general',
      priority: priority || 'normal',
      targetAudience: targetAudience || 'all',
      postedBy: req.user.id,
      block: getWardenBlock(req)
    });

    res.status(201).json({ success: true, message: "Notice posted", data: notice });
  } catch (err) {
    next(err);
  }
};
