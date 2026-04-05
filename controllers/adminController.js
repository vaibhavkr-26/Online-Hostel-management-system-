// controllers/adminController.js
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { User, Student, Room, Fee, Complaint, Notice, GatePass, Attendance, Notification, Settings } = require("../models");

const emitFeeReminder = (io, student, payload) => {
  if (!io || !student?._id) return;
  const studentRoomId = `student_${student._id}`;
  io.to(studentRoomId).emit("feeReminder", payload);
  io.to(studentRoomId).emit("dataUpdated", { type: "fee_reminder", ...payload });

  if (student.user_id) {
    const userRoomId = `student_${student.user_id}`;
    io.to(userRoomId).emit("feeReminder", payload);
    io.to(userRoomId).emit("dataUpdated", { type: "fee_reminder", ...payload });
  }
};

// ── GET /api/admin/dashboard ──────────────────────────────────────────────────
exports.getDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalRooms,
      availableRooms,
      occupiedRooms,
      pendingComplaints,
      pendingGatePasses,
      feeDefaulters,
      recentComplaints,
      recentGatePasses,
    ] = await Promise.all([
      Student.countDocuments({ is_active: true }),
      Room.countDocuments(),
      Room.countDocuments({ status: "available" }),
      Room.countDocuments({ status: { $in: ["unavailable", "occupied"] } }),
      Complaint.countDocuments({ status: { $in: ["pending", "in_progress"] } }),
      GatePass.countDocuments({ status: "pending" }),
      Fee.countDocuments({ status: { $in: ["overdue", "pending"] } }),
      Complaint.find()
        .sort({ created_at: -1 })
        .limit(5)
        .populate({ path: "student_id", select: "name roll_no", strictPopulate: false }),
      GatePass.find()
        .sort({ created_at: -1 })
        .limit(5)
        .populate({ path: "student_id", select: "name roll_no", strictPopulate: false }),
    ]);

    // Fee collection stats using aggregation pipeline
    const feeStats = await Fee.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: "$total_amount" },
          collected: { $sum: "$paid_amount" },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        stats: {
          total_students: totalStudents,
          total_rooms: totalRooms,
          available_rooms: availableRooms,
          occupied_rooms: occupiedRooms,
          pending_complaints: pendingComplaints,
          pending_gate_passes: pendingGatePasses,
          fee_defaulters: feeDefaulters,
          total_fees: parseFloat(feeStats[0]?.total || 0),
          fees_collected: parseFloat(feeStats[0]?.collected || 0),
        },
        recent_complaints: recentComplaints,
        recent_gate_passes: recentGatePasses,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/admin/students ───────────────────────────────────────────────────
exports.getStudents = async (req, res, next) => {
  try {
    const { search, room_id, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    let filter = { is_active: true };
    if (room_id) filter.room_id = new mongoose.Types.ObjectId(room_id);

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { roll_no: { $regex: search, $options: "i" } },
        { course: { $regex: search, $options: "i" } },
      ];
    }

    const [students, count] = await Promise.all([
      Student.find(filter)
        .populate({ path: "room_id", select: "room_number block", strictPopulate: false })
        .sort({ name: 1 })
        .limit(parseInt(limit))
        .skip(skip),
      Student.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: students,
      pagination: { total: count, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(count / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/student ───────────────────────────────────────────────────
exports.createStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      name,
      roll_no,
      course,
      year,
      semester,
      contact,
      email,
      room_id,
      room_no,
      roomNo,
      block,
      guardian_name,
      guardian_contact,
      address,
    } = req.body;
    let { password } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length < 3) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: "Valid name (min 3 chars) is required." });
    }

    if (!roll_no || !course || !contact) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: "roll_no, course, and contact are required." });
    }

    if (!password) {
      password = "password123";
    }

    // Check duplicate roll_no
    const exists = await User.findOne({ roll_no }).session(session);
    if (exists) {
      await session.abortTransaction();
      session.endSession();
      return res.status(409).json({ success: false, message: "Roll number already registered." });
    }

    // Resolve room from room_id or (block + room number)
    let resolvedRoomId = room_id || null;
    if (!resolvedRoomId && (room_no || roomNo)) {
      const incomingRoom = String(room_no || roomNo).trim();
      const compactRoom = incomingRoom.replace(/\s+/g, "").replace(/-/g, "");
      const blockValue = String(block || "").trim().toUpperCase();

      const roomFilter = {
        $or: [{ room_number: incomingRoom }, { room_number: compactRoom }],
      };
      if (blockValue) roomFilter.block = blockValue;

      const matchedRoom = await Room.findOne(roomFilter).session(session);
      if (!matchedRoom) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({
          success: false,
          message: blockValue
            ? `Room ${incomingRoom} not found in Block ${blockValue}.`
            : `Room ${incomingRoom} not found.`,
        });
      }
      resolvedRoomId = matchedRoom._id;
    }

    if (resolvedRoomId) {
      const assignedCount = await Student.countDocuments({
        room_id: resolvedRoomId,
        is_active: true,
      }).session(session);
      const roomDetails = await Room.findById(resolvedRoomId).session(session);
      if (!roomDetails) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({ success: false, message: "Assigned room not found." });
      }
      if (assignedCount >= Number(roomDetails.capacity || 0)) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({
          success: false,
          message: `Room ${roomDetails.room_number} is already full.`,
        });
      }
    }

    // Create user account
    const user = await User.create([
      {
        name,
        role: "student",
        roll_no,
        email: email || undefined,
        phone: contact || undefined,
        password,
      },
    ], { session });

    // Create student profile
    const student = await Student.create(
      [{
        user_id: user[0]._id,
        name,
        roll_no,
        course,
        year: year || 1,
        semester: Number(semester || 1),
        contact,
        email,
        room_id: resolvedRoomId || null,
        guardian_name,
        guardian_contact,
        address,
      }],
      { session }
    );

    // If room assigned, update room occupancy
    if (resolvedRoomId) {
      await Room.findByIdAndUpdate(
        resolvedRoomId,
        { $inc: { current_occupancy: 1 } },
        { session, new: true }
      );

      // Update room status based on capacity
      const updatedRoom = await Room.findById(resolvedRoomId).session(session);
      if (updatedRoom && updatedRoom.current_occupancy >= updatedRoom.capacity) {
        await Room.findByIdAndUpdate(
          resolvedRoomId,
          { status: "unavailable" },
          { session }
        );
      }
    }

    await session.commitTransaction();
    session.endSession();

    // Emit real-time update
    req.app.get("io").emit("dataUpdated", { type: "student_added", student_id: student[0]._id });

    res.status(201).json({ success: true, message: "Student added successfully.", data: { user_id: user[0]._id, student_id: student[0]._id } });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// ── PUT /api/admin/student/:id ────────────────────────────────────────────────
exports.updateStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const student = await Student.findById(id).session(session);
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const name = typeof req.body.name === "string" ? req.body.name.trim() : undefined;
    const course = typeof req.body.course === "string" ? req.body.course.trim() : undefined;
    const year = req.body.year !== undefined ? Number(req.body.year) : undefined;
    const semester = req.body.semester !== undefined ? Number(req.body.semester) : undefined;
    const contact = typeof (req.body.contact || req.body.phone) === "string"
      ? String(req.body.contact || req.body.phone).trim()
      : undefined;
    const email = typeof req.body.email === "string" ? req.body.email.trim() : undefined;
    const rollNo = typeof (req.body.roll_no || req.body.rollNumber) === "string"
      ? String(req.body.roll_no || req.body.rollNumber).trim()
      : undefined;
    const guardian_name = typeof req.body.guardian_name === "string" ? req.body.guardian_name.trim() : undefined;
    const guardian_contact = typeof req.body.guardian_contact === "string" ? req.body.guardian_contact.trim() : undefined;
    const address = typeof req.body.address === "string" ? req.body.address.trim() : undefined;

    let nextRoomId = req.body.room_id;
    const roomText = req.body.room_no || req.body.roomNo;
    const block = typeof req.body.block === "string" ? req.body.block.trim().toUpperCase() : "";

    // Resolve room from text + optional block when room_id is not provided.
    if ((nextRoomId === undefined || nextRoomId === null || nextRoomId === "") && roomText) {
      const incomingRoom = String(roomText).trim();
      const compactRoom = incomingRoom.replace(/\s+/g, "").replace(/-/g, "");

      const roomFilter = {
        $or: [{ room_number: incomingRoom }, { room_number: compactRoom }],
      };
      if (block) roomFilter.block = block;

      const matchedRoom = await Room.findOne(roomFilter).session(session);
      if (!matchedRoom) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({
          success: false,
          message: block
            ? `Room ${incomingRoom} not found in Block ${block}.`
            : `Room ${incomingRoom} not found.`,
        });
      }

      nextRoomId = matchedRoom._id;
    }

    // Empty room_id means remove room assignment.
    if (nextRoomId === "") {
      nextRoomId = null;
    }

    if (rollNo) {
      const duplicate = await User.findOne({ roll_no: rollNo, _id: { $ne: student.user_id } }).session(session);
      if (duplicate) {
        await session.abortTransaction();
        session.endSession();
        return res.status(409).json({ success: false, message: "Roll number already registered." });
      }
    }

    // Handle room change – adjust occupancy counts
    if (nextRoomId !== undefined && String(nextRoomId || "") !== String(student.room_id || "")) {
      if (nextRoomId) {
        const assignedCount = await Student.countDocuments({
          room_id: nextRoomId,
          is_active: true,
          _id: { $ne: student._id },
        }).session(session);
        const targetRoom = await Room.findById(nextRoomId).session(session);
        if (!targetRoom) {
          await session.abortTransaction();
          session.endSession();
          return res.status(404).json({ success: false, message: "Target room not found." });
        }
        if (assignedCount >= Number(targetRoom.capacity || 0)) {
          await session.abortTransaction();
          session.endSession();
          return res.status(400).json({
            success: false,
            message: `Room ${targetRoom.room_number} is already full.`,
          });
        }
      }

      if (student.room_id) {
        await Room.findByIdAndUpdate(
          student.room_id,
          { $inc: { current_occupancy: -1 }, status: "available" },
          { session }
        );
      }
      if (nextRoomId) {
        await Room.findByIdAndUpdate(
          nextRoomId,
          { $inc: { current_occupancy: 1 } },
          { session, new: true }
        );

        // Update room status based on capacity
        const updatedRoom = await Room.findById(nextRoomId).session(session);
        if (updatedRoom && updatedRoom.current_occupancy >= updatedRoom.capacity) {
          await Room.findByIdAndUpdate(
            nextRoomId,
            { status: "unavailable" },
            { session }
          );
        }
      }
    }

    const studentUpdate = {};
    if (name !== undefined) studentUpdate.name = name;
    if (course !== undefined) studentUpdate.course = course;
    if (year !== undefined && !Number.isNaN(year)) studentUpdate.year = year;
    if (semester !== undefined && !Number.isNaN(semester)) studentUpdate.semester = semester;
    if (contact !== undefined) studentUpdate.contact = contact;
    if (email !== undefined) studentUpdate.email = email;
    if (nextRoomId !== undefined) studentUpdate.room_id = nextRoomId || null;
    if (guardian_name !== undefined) studentUpdate.guardian_name = guardian_name;
    if (guardian_contact !== undefined) studentUpdate.guardian_contact = guardian_contact;
    if (address !== undefined) studentUpdate.address = address;
    if (rollNo !== undefined) studentUpdate.roll_no = rollNo;

    await Student.findByIdAndUpdate(
      id,
      studentUpdate,
      { session, new: true }
    );

    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (email !== undefined) userUpdate.email = email || undefined;
    if (contact !== undefined) userUpdate.phone = contact || undefined;
    if (rollNo !== undefined) userUpdate.roll_no = rollNo;

    if (Object.keys(userUpdate).length > 0) {
      await User.findByIdAndUpdate(student.user_id, userUpdate, { session });
    }

    await session.commitTransaction();
    session.endSession();

    const updatedStudent = await Student.findById(id);
    req.app.get("io").emit("dataUpdated", { type: "student_updated", student_id: id });
    res.json({ success: true, message: "Student updated.", data: updatedStudent });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// ── POST /api/admin/students/allot-room ──────────────────────────────────────
exports.allotRoomByRollNo = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { roll_no, room_no, roomNo, block } = req.body;
    const normalizedRoll = String(roll_no || "").trim();
    const incomingRoom = String(room_no || roomNo || "").trim();
    const compactRoom = incomingRoom.replace(/\s+/g, "").replace(/-/g, "");
    const normalizedBlock = String(block || "").trim().toUpperCase();

    if (!normalizedRoll || !incomingRoom) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: "roll_no and room_no are required." });
    }

    const rollRegex = new RegExp(`^${normalizedRoll.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    const student = await Student.findOne({ roll_no: rollRegex }).session(session);
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: `Student with roll no ${normalizedRoll} not found.` });
    }

    const roomFilter = {
      $or: [{ room_number: incomingRoom }, { room_number: compactRoom }],
    };
    if (normalizedBlock) roomFilter.block = normalizedBlock;

    const room = await Room.findOne(roomFilter).session(session);
    if (!room) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        success: false,
        message: normalizedBlock
          ? `Room ${incomingRoom} not found in Block ${normalizedBlock}.`
          : `Room ${incomingRoom} not found.`,
      });
    }

    if (String(student.room_id || "") === String(room._id)) {
      await session.commitTransaction();
      session.endSession();
      return res.json({ success: true, message: `Student is already allotted to room ${room.room_number}.` });
    }

    const assignedCount = await Student.countDocuments({
      room_id: room._id,
      is_active: true,
      _id: { $ne: student._id },
    }).session(session);
    if (assignedCount >= Number(room.capacity || 0)) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: `Room ${room.room_number} is already full.` });
    }

    if (student.room_id) {
      const oldRoom = await Room.findByIdAndUpdate(
        student.room_id,
        { $inc: { current_occupancy: -1 } },
        { session, new: true }
      );
      if (oldRoom) {
        const oldStatus = Number(oldRoom.current_occupancy) >= Number(oldRoom.capacity) ? "unavailable" : "available";
        await Room.findByIdAndUpdate(oldRoom._id, { status: oldStatus }, { session });
      }
    }

    const updatedRoom = await Room.findByIdAndUpdate(
      room._id,
      { $inc: { current_occupancy: 1 } },
      { session, new: true }
    );
    if (updatedRoom) {
      const newStatus = Number(updatedRoom.current_occupancy) >= Number(updatedRoom.capacity) ? "unavailable" : "available";
      await Room.findByIdAndUpdate(updatedRoom._id, { status: newStatus }, { session });
    }

    student.room_id = room._id;
    await student.save({ session });

    await session.commitTransaction();
    session.endSession();

    req.app.get("io")?.emit("dataUpdated", {
      type: "room_allotted",
      student_id: student._id,
      room_id: room._id,
    });

    return res.json({
      success: true,
      message: `Room ${room.room_number} allotted to ${student.name || student.roll_no}.`,
      data: { student_id: student._id, room_id: room._id, roll_no: student.roll_no, room_number: room.room_number },
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// ── DELETE /api/admin/student/:id ─────────────────────────────────────────────
exports.deleteStudent = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const student = await Student.findById(req.params.id).session(session);
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    // Hard delete: remove student and user records
    await Student.findByIdAndDelete(req.params.id, { session });
    await User.findByIdAndDelete(student.user_id, { session });

    if (student.room_id) {
      await Room.findByIdAndUpdate(
        student.room_id,
        { $inc: { current_occupancy: -1 }, status: "available" },
        { session }
      );
    }

    await session.commitTransaction();
    session.endSession();

    req.app.get("io").emit("dataUpdated", { type: "student_removed", student_id: req.params.id });
    res.json({ success: true, message: "Student deleted permanently." });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// ── GET /api/admin/complaints ─────────────────────────────────────────────────
exports.getComplaints = async (req, res, next) => {
  try {
    const { status, category, page = 1, limit = 20 } = req.query;
    let filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;

    const skip = (page - 1) * limit;

    const [complaints, count] = await Promise.all([
      Complaint.find(filter)
        .populate({
          path: "student_id",
          select: "name roll_no room_id",
          populate: {
            path: "room_id",
            select: "room_number block",
          },
        })
        .populate({ path: "resolved_by", select: "name role", strictPopulate: false })
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip),
      Complaint.countDocuments(filter),
    ]);

    const issues = complaints.map((complaint) => {
      const row = complaint.toObject ? complaint.toObject() : complaint;
      return {
        ...row,
        student: row.student_id?.name || row.student || "Unknown",
        room: row.student_id?.room_id?.room_number || row.room_number || "N/A",
        date: row.createdAt || row.created_at,
      };
    });

    res.json({ success: true, data: issues, issues, pagination: { total: count, page: parseInt(page) } });
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/admin/complaint/:id ──────────────────────────────────────────────
exports.updateComplaint = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id).populate({
      path: "student_id",
      select: "name roll_no",
      strictPopulate: false
    });
    if (!complaint) return res.status(404).json({ success: false, message: "Complaint not found." });

    const { status, admin_remarks, priority, response, assignedTo, assigned_to } = req.body;
    const updates = {};

    const normalizedStatus = status
      ? String(status).toLowerCase().trim().replace(/[\s-]+/g, "_")
      : "";
    const normalizedPriority = priority
      ? String(priority).toLowerCase().trim()
      : "";

    if (normalizedStatus) updates.status = normalizedStatus;
    if (normalizedPriority) updates.priority = normalizedPriority;
    if (admin_remarks) updates.admin_remarks = admin_remarks;
    if (response) updates.response = response;
    if (assignedTo || assigned_to) updates.assigned_to = assignedTo || assigned_to;
    if (normalizedStatus === "resolved") {
      updates.resolved_at = new Date();
      updates.resolved_by = req.user.id;
    } else if (normalizedStatus) {
      updates.resolved_by = null;
    }

    const updatedComplaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate({ path: "student_id", select: "name roll_no", strictPopulate: false })
      .populate({ path: "assigned_to", select: "name", strictPopulate: false })
      .populate({ path: "resolved_by", select: "name role", strictPopulate: false });

    // Notify the specific student in real-time
    const io = req.app.get("io");
    if (complaint.student_id?._id) {
      io.to(`student_${complaint.student_id._id}`).emit("complaintUpdated", {
        complaint_id: complaint._id,
        status: updatedComplaint.status,
        admin_remarks: updatedComplaint.admin_remarks,
      });
    }
    io.to("admin_room").emit("dataUpdated", { type: "complaint_updated" });

    // Notify wardens too so assigned/update changes reflect immediately in warden panel.
    io.to("warden_room").emit("dataUpdated", {
      type: "complaint_updated",
      complaint_id: updatedComplaint._id,
      status: updatedComplaint.status,
      assigned_to: updatedComplaint.assigned_to?._id || updates.assigned_to || null,
    });

    if (updates.assigned_to) {
      const assignedWarden = await User.findById(updates.assigned_to).select("block name");
      if (assignedWarden?.block) {
        io.to(`warden_${assignedWarden.block}`).emit("dataUpdated", {
          type: "complaint_assigned",
          complaint_id: updatedComplaint._id,
          assigned_to: updates.assigned_to,
          block: assignedWarden.block,
        });
      }
    }

    res.json({ success: true, message: "Issue updated successfully.", data: updatedComplaint, issue: updatedComplaint });
  } catch (err) {
    console.error('[PUT /admin/issues/:id]', err.message);
    next(err);
  }
};

// ── GET /api/admin/fees ───────────────────────────────────────────────────────
exports.getFees = async (req, res, next) => {
  try {
    const { status } = req.query;
    let filter = {};
    if (status) filter.status = status;

    const fees = await Fee.find(filter)
      .populate({
        path: "student_id",
        select: "name roll_no contact room_id",
        populate: {
          path: "room_id",
          select: "room_number block",
        },
        strictPopulate: false,
      })
      .sort({ due_date: 1 });

    const stats = fees.reduce(
      (accumulator, fee) => {
        const totalAmount = Number(fee.total_amount || 0);
        const paidAmount = Number(fee.paid_amount || 0);

        accumulator.totalCollected += paidAmount;
        accumulator.totalPending += Math.max(totalAmount - paidAmount, 0);

        const dueDate = fee.due_date ? new Date(fee.due_date) : null;
        const now = new Date();
        if (dueDate && dueDate.getMonth() === now.getMonth() && dueDate.getFullYear() === now.getFullYear()) {
          accumulator.thisMonth += totalAmount;
        }

        return accumulator;
      },
      { totalCollected: 0, totalPending: 0, thisMonth: 0 }
    );

    res.json({ success: true, data: fees, fees, stats });
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/admin/fee/:id ────────────────────────────────────────────────────
exports.updateFee = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ success: false, message: "Fee record not found." });

    const { paid_amount, payment_method, transaction_id, status } = req.body;
    const updates = { paid_amount, payment_method, transaction_id };

    if (paid_amount >= fee.total_amount) {
      updates.status = "paid";
      updates.payment_date = new Date();
    } else if (paid_amount > 0) {
      updates.status = "partial";
    }
    if (status) updates.status = status;

    const updatedFee = await Fee.findByIdAndUpdate(req.params.id, updates, { new: true });

    // Notify student
    if (fee.student_id) {
      const studentId = fee.student_id._id || fee.student_id;
      req.app.get("io")?.to(`student_${studentId}`).emit("feeUpdated", {
        fee_id: fee._id,
        status: updatedFee.status,
        paid_amount: updatedFee.paid_amount,
      });
    }
    req.app.get("io")?.emit("dataUpdated", { type: "fee_updated", fee_id: updatedFee._id });

    res.json({ success: true, message: "Fee updated successfully", data: updatedFee, fee: updatedFee });
  } catch (err) {
    console.error('[PUT /admin/fee/:id]', err.message);
    next(err);
  }
};

// ── POST /api/admin/fee-reminder ──────────────────────────────────────────────
exports.sendFeeReminder = async (req, res, next) => {
  try {
    const { fee_id } = req.body;
    if (!fee_id || !mongoose.Types.ObjectId.isValid(fee_id)) {
      return res.status(400).json({ success: false, message: "A valid fee_id is required." });
    }

    const fee = await Fee.findById(fee_id)
      .populate({ path: "student_id", select: "name roll_no user_id", strictPopulate: false });

    if (!fee) return res.status(404).json({ success: false, message: "Fee record not found." });

    const dueDateLabel = fee.due_date ? new Date(fee.due_date).toLocaleDateString() : "N/A";

    // Store in DB
    const notification = await Notification.create({
      student_id: fee.student_id._id,
      title: "Fee Payment Reminder",
      message: `Gentle reminder: Your fee for ${fee.month} (Due: ${dueDateLabel}) is still pending. Please pay to avoid late fees.`,
      type: "fee_reminder",
    });

    emitFeeReminder(req.app.get("io"), fee.student_id, {
      fee_id: fee._id,
      title: notification.title,
      message: notification.message,
      created_at: notification.createdAt,
    });

    res.json({ success: true, message: "Fee reminder sent." });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/admin/fees/send-reminder ───────────────────────────────────────
exports.sendBulkFeeReminders = async (req, res, next) => {
  try {
    const unpaidFees = await Fee.find({ status: { $in: ["pending", "overdue", "partial"] } })
      .populate({ path: "student_id", select: "name roll_no user_id", strictPopulate: false });

    let sentCount = 0;
    let failedCount = 0;

    for (const fee of unpaidFees) {
      try {
        if (!fee.student_id?._id) {
          failedCount += 1;
          continue;
        }

        const dueDateLabel = fee.due_date ? new Date(fee.due_date).toLocaleDateString() : "N/A";

        const notification = await Notification.create({
          student_id: fee.student_id._id,
          title: "Fee Payment Reminder",
          message: `Gentle reminder: Your fee for ${fee.month} (Due: ${dueDateLabel}) is still pending. Please pay to avoid late fees.`,
          type: "fee_reminder",
        });

        emitFeeReminder(req.app.get("io"), fee.student_id, {
          fee_id: fee._id,
          title: notification.title,
          message: notification.message,
          created_at: notification.createdAt,
        });

        sentCount += 1;
      } catch (notificationErr) {
        failedCount += 1;
        console.error("[POST /admin/fees/send-reminder] reminder failed for fee", fee._id, notificationErr.message);
      }
    }

    res.json({
      success: true,
      message:
        sentCount > 0
          ? `Reminders sent to ${sentCount} student(s).${failedCount > 0 ? ` ${failedCount} record(s) were skipped.` : ""}`
          : "No unpaid fee records found.",
      sent: sentCount,
      failed: failedCount,
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/admin/rooms ──────────────────────────────────────────────────────
exports.getRooms = async (req, res, next) => {
  try {
    const { block, status } = req.query;
    let filter = {};
    if (block) filter.block = block;
    if (status) filter.status = status;

    const rooms = await Room.find(filter)
      .populate({
        path: "students",
        select: "id name roll_no",
        match: { is_active: true },
        strictPopulate: false,
      })
      .sort({ block: 1, room_number: 1 });

    const occupancyByRoom = await Student.aggregate([
      { $match: { is_active: true, room_id: { $ne: null } } },
      { $group: { _id: "$room_id", occupied: { $sum: 1 } } },
    ]);
    const occupiedMap = new Map(
      occupancyByRoom.map((entry) => [String(entry._id), Number(entry.occupied || 0)])
    );

    const syncOps = [];
    for (const room of rooms) {
      const actualOccupancy = Number(occupiedMap.get(String(room._id)) || 0);
      const expectedStatus = actualOccupancy >= Number(room.capacity || 0) ? "unavailable" : "available";
      const nextStatus = room.status === "maintenance" ? "maintenance" : expectedStatus;

      if (Number(room.current_occupancy || 0) !== actualOccupancy || room.status !== nextStatus) {
        syncOps.push({
          updateOne: {
            filter: { _id: room._id },
            update: { $set: { current_occupancy: actualOccupancy, status: nextStatus } },
          },
        });
      }

      room.current_occupancy = actualOccupancy;
      room.status = nextStatus;
    }

    if (syncOps.length > 0) {
      await Room.bulkWrite(syncOps);
    }

    res.json({ success: true, data: rooms });
  } catch (err) {
    console.error('[GET /admin/rooms]', err.message);
    next(err);
  }
};

// ── POST /api/admin/room ──────────────────────────────────────────────────────
exports.createRoom = async (req, res, next) => {
  try {
    const room = await Room.create(req.body);
    req.app.get("io").emit("dataUpdated", { type: "room_added" });
    res.status(201).json({ success: true, message: "Room created.", data: room });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/admin/notice ────────────────────────────────────────────────────
exports.postNotice = async (req, res, next) => {
  try {
    const { title, message, target_role, pinned } = req.body;
    if (!title || !message) return res.status(400).json({ success: false, message: "title and message are required." });

    // Set auto-expiry to 24 hours from now
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const notice = await Notice.create({
      title,
      message,
      created_by: req.user._id,
      target_role: target_role || "all",
      pinned: pinned || false,
      expires_at: expiresAt,
    });

    // Broadcast notice to all connected clients instantly
    req.app.get("io").emit("newNotice", {
      _id: notice._id,
      title: notice.title,
      message: notice.message,
      target_role: notice.target_role,
      created_at: notice.createdAt,
      expires_at: notice.expires_at,
    });

    res.status(201).json({ success: true, message: "Notice posted.", data: notice });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/admin/notices ────────────────────────────────────────────────────
exports.getNotices = async (req, res, next) => {
  try {
    const notices = await Notice.find({
      $or: [
        { expires_at: { $gt: new Date() } },
        { expires_at: null },
      ],
    })
      .sort({ pinned: -1, createdAt: -1 })
      .populate({ path: "created_by", select: "name", strictPopulate: false });

    res.json({ success: true, data: notices });
  } catch (err) {
    next(err);
  }
};

// ── POST /api/admin/fee/bulk ──────────────────────────────────────────────────
// Generate fee records for all active students
exports.generateMonthlyFees = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { month, year, due_date } = req.body;
    if (!month || !year || !due_date) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: "month, year, due_date required." });
    }

    const monthLabel = `${month} ${year}`;
    const students = await Student.find({ is_active: true })
      .populate({ path: "room_id", strictPopulate: false })
      .session(session);

    const feeRecords = students.map((s) => ({
      student_id: s._id,
      month: monthLabel,
      total_amount: s.room_id ? parseFloat(s.room_id.monthly_rent) : 5000,
      paid_amount: 0,
      status: "pending",
      due_date,
    }));

    // Use upsert to avoid duplicate fees for same month/student
    const createdFees = [];
    for (const feeRecord of feeRecords) {
      const existingFee = await Fee.findOne({
        student_id: feeRecord.student_id,
        month: feeRecord.month,
      }).session(session);

      if (!existingFee) {
        const newFee = await Fee.create([feeRecord], { session });
        createdFees.push(newFee[0]);
      }
    }

    await session.commitTransaction();
    session.endSession();

    req.app.get("io").emit("dataUpdated", { type: "fees_generated", month: monthLabel });
    res.json({ success: true, message: `Fee records generated for ${createdFees.length} students.` });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// ── GET /api/admin/warden ─ Create warden ────────────────────────────────────
exports.createWarden = async (req, res, next) => {
  try {
    const { name, email, phone, block, password } = req.body;
    let { warden_id } = req.body;
    const normalizedBlock = String(block || "").trim().toUpperCase();
    const normalizedEmail = String(email || "").trim();

    if (!name || !password) {
      return res.status(400).json({ success: false, message: "name and password are required." });
    }

    if (!warden_id) {
      const blockPrefix = normalizedBlock || "X";
      const blockFilter = normalizedBlock ? { block: blockPrefix } : { $or: [{ block: null }, { block: "" }, { block: { $exists: false } }] };
      const count = await User.countDocuments({ role: "warden", ...blockFilter });
      warden_id = `W${blockPrefix}${String(count + 1).padStart(3, "0")}`;
    }

    const duplicate = await User.findOne({
      $or: [
        { warden_id },
        ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
      ],
    });

    if (duplicate) {
      return res.status(409).json({ success: false, message: "Warden with same email or ID already exists." });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail || undefined,
      phone: phone ? String(phone).trim() : undefined,
      role: "warden",
      warden_id: String(warden_id).trim().toUpperCase(),
      block: normalizedBlock || undefined,
      password,
    });

    const payload = user.toObject();
    delete payload.password;

    req.app.get("io")?.emit("dataUpdated", { type: "warden_added", warden_id: user._id });
    res.status(201).json({ success: true, message: "Warden created.", data: payload, warden: payload });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/admin/settings ───────────────────────────────────────────────────
exports.getSettings = async (req, res, next) => {
  try {
    const settings = await Settings.getInstance();
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
};

// ── PUT /api/admin/settings ───────────────────────────────────────────────────
exports.updateSettings = async (req, res, next) => {
  try {
    const allowedFields = [
      'darkMode',
      'emailNotifications',
      'pushNotifications',
      'autoApproveGatePass',
      'maintenanceMode',
      'feeReminders',
      'reminderDays',
      'maxRoomCapacity'
    ];

    const updates = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    updates.updated_by = req.user.id;

    const settings = await Settings.findOneAndUpdate(
      {},
      updates,
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ success: true, message: 'Settings updated successfully', settings });
  } catch (err) {
    next(err);
  }
};

// ==============================================
// ROOM MANAGEMENT (Update/Delete)
// ==============================================
exports.updateRoom = async (req, res, next) => {
  try {
    const existingRoom = await Room.findById(req.params.id);
    if (!existingRoom) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (req.body.capacity !== undefined) {
      const nextCapacity = Number(req.body.capacity);
      const actualOccupancy = await Student.countDocuments({
        room_id: existingRoom._id,
        is_active: true,
      });
      if (!Number.isFinite(nextCapacity) || nextCapacity < actualOccupancy) {
        return res.status(400).json({
          success: false,
          message: `Capacity cannot be less than current occupancy (${actualOccupancy}).`,
        });
      }
    }

    const room = await Room.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    req.app.get("io")?.emit("dataUpdated", { type: "room_updated", room_id: room?._id || req.params.id });
    res.json({ success: true, message: 'Room updated successfully', room });
  } catch (err) {
    next(err);
  }
};

exports.deleteRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }
    // Check if room has students
    const studentCount = await Student.countDocuments({ room_id: req.params.id });
    if (studentCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete room with assigned students'
      });
    }
    await Room.findByIdAndDelete(req.params.id);
    req.app.get("io")?.emit("dataUpdated", { type: "room_deleted", room_id: req.params.id });
    res.json({ success: true, message: 'Room deleted successfully' });
  } catch (err) {
    console.error('[DELETE /admin/rooms/:id]', err.message);
    next(err);
  }
};

// ==============================================
// FEE MANAGEMENT
// ==============================================
exports.createFee = async (req, res, next) => {
  try {
    const {
      student_id,
      studentId,
      month,
      semester,
      total_amount,
      roomRent,
      messCharges,
      otherCharges,
      paid_amount,
      due_date,
      remarks,
      status,
    } = req.body;

    const resolvedStudentId = student_id || studentId;
    if (!resolvedStudentId) {
      return res.status(400).json({ success: false, message: 'student_id is required.' });
    }

    let student = null;
    if (mongoose.Types.ObjectId.isValid(resolvedStudentId)) {
      student = await Student.findById(resolvedStudentId);
    }
    if (!student) {
      student = await Student.findOne({ roll_no: resolvedStudentId });
    }

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const computedTotal = Number(total_amount ?? roomRent ?? 0) + Number(messCharges || 0) + Number(otherCharges || 0);
    const feeMonth = month || semester;

    if (!feeMonth || !due_date) {
      return res.status(400).json({ success: false, message: 'month and due_date are required.' });
    }

    const fee = await Fee.create({
      student_id: student._id,
      month: feeMonth,
      total_amount: computedTotal,
      paid_amount: Number(paid_amount || 0),
      status: status || 'pending',
      due_date,
      remarks,
    });

    const populatedFee = await Fee.findById(fee._id).populate({
      path: 'student_id',
      select: 'name roll_no contact room_id',
      populate: {
        path: 'room_id',
        select: 'room_number block',
      },
      strictPopulate: false,
    });

    req.app.get("io")?.emit("dataUpdated", { type: "fee_created", fee_id: populatedFee?._id || fee._id });

    res.status(201).json({ success: true, message: 'Fee created successfully', fee: populatedFee, data: populatedFee });
  } catch (err) {
    next(err);
  }
};

exports.sendFeeReminderToStudent = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id)
      .populate({ path: 'student_id', select: 'name roll_no user_id', strictPopulate: false });
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee record not found' });
    }

    if (!fee.student_id?._id) {
      return res.status(400).json({ success: false, message: 'Fee has no linked student.' });
    }

    const dueDateLabel = fee.due_date ? new Date(fee.due_date).toLocaleDateString() : "N/A";
    const notification = await Notification.create({
      student_id: fee.student_id._id,
      title: "Fee Payment Reminder",
      message: `Gentle reminder: Your fee for ${fee.month} (Due: ${dueDateLabel}) is still pending. Please pay to avoid late fees.`,
      type: "fee_reminder",
    });

    emitFeeReminder(req.app.get("io"), fee.student_id, {
      fee_id: fee._id,
      title: notification.title,
      message: notification.message,
      created_at: notification.createdAt,
    });

    // Keep existing tracking fields too
    fee.reminderSent = true;
    fee.reminderDate = new Date();
    await fee.save();

    res.json({
      success: true,
      message: `Reminder sent to ${fee.student_id?.name || fee.student_id?.roll_no || 'student'}`,
      data: notification,
    });
  } catch (err) {
    next(err);
  }
};

// ==============================================
// GATE PASS MANAGEMENT
// ==============================================
exports.getGatePasses = async (req, res, next) => {
  try {
    const gatePasses = await GatePass.find()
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

    const rows = gatePasses.map((pass) => {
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

    res.json({ success: true, passes: rows, gatePasses: rows, data: rows });
  } catch (err) {
    console.error('[GET /admin/gatepasses]', err.message);
    next(err);
  }
};

exports.approveGatePass = async (req, res, next) => {
  try {
    const gatePass = await GatePass.findByIdAndUpdate(
      req.params.id,
      {
        status: 'approved',
        approved_by: req.user.id,
        approved_at: new Date()
      },
      { new: true }
    ).populate({ path: 'student_id', select: 'name room_number', strictPopulate: false });

    if (!gatePass) {
      return res.status(404).json({ success: false, message: 'Gate pass not found' });
    }
    res.json({ success: true, message: 'Gate pass approved', pass: gatePass, gatePass });
  } catch (err) {
    console.error('[PATCH /admin/gatepasses/:id/approve]', err.message);
    next(err);
  }
};

exports.rejectGatePass = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const gatePass = await GatePass.findByIdAndUpdate(
      req.params.id,
      {
        status: 'rejected',
        rejected_by: req.user.id,
        rejection_reason: reason || 'Request denied'
      },
      { new: true }
    ).populate({ path: 'student_id', select: 'name room_number', strictPopulate: false });

    if (!gatePass) {
      return res.status(404).json({ success: false, message: 'Gate pass not found' });
    }
    res.json({ success: true, message: 'Gate pass rejected', pass: gatePass, gatePass });
  } catch (err) {
    console.error('[PATCH /admin/gatepasses/:id/reject]', err.message);
    next(err);
  }
};

exports.updateGatePass = async (req, res, next) => {
  try {
    const gatePass = await GatePass.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate({ path: 'student_id', select: 'name room_number', strictPopulate: false });

    if (!gatePass) {
      return res.status(404).json({ success: false, message: 'Gate pass not found' });
    }
    res.json({ success: true, message: 'Gate pass updated', gatePass });
  } catch (err) {
    console.error('[PUT /admin/gatepasses/:id]', err.message);
    next(err);
  }
};

// ==============================================
// WARDEN MANAGEMENT
// ==============================================
exports.getWardens = async (req, res, next) => {
  try {
    const wardens = await User.find({ role: 'warden' }).sort({ createdAt: -1 });

    // Backfill missing warden IDs for old records so admin UI always shows IDs.
    for (const warden of wardens) {
      if (warden.warden_id) continue;

      const blockPrefix = String(warden.block || "X").trim().toUpperCase() || "X";
      const baseFilter = blockPrefix === "X"
        ? { role: "warden", $or: [{ block: null }, { block: "" }, { block: { $exists: false } }] }
        : { role: "warden", block: blockPrefix };

      let seq = await User.countDocuments(baseFilter);
      let candidate = "";

      do {
        seq += 1;
        candidate = `W${blockPrefix}${String(seq).padStart(3, "0")}`;
      } while (await User.exists({ role: "warden", warden_id: candidate, _id: { $ne: warden._id } }));

      warden.warden_id = candidate;
      await warden.save();
    }

    const payload = wardens.map((warden) => {
      const row = warden.toObject();
      delete row.password;
      return row;
    });
    res.json({ success: true, wardens: payload });
  } catch (err) {
    next(err);
  }
};

exports.updateWarden = async (req, res, next) => {
  try {
    const { password, ...updateData } = req.body;
    const warden = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'warden' },
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    if (!warden) {
      return res.status(404).json({ success: false, message: 'Warden not found' });
    }
    req.app.get("io")?.emit("dataUpdated", { type: "warden_updated", warden_id: warden._id });
    res.json({ success: true, message: 'Warden updated successfully', warden });
  } catch (err) {
    next(err);
  }
};

exports.deleteWarden = async (req, res, next) => {
  try {
    const warden = await User.findOneAndDelete({ _id: req.params.id, role: 'warden' });
    if (!warden) {
      return res.status(404).json({ success: false, message: 'Warden not found' });
    }
    req.app.get("io")?.emit("dataUpdated", { type: "warden_deleted", warden_id: warden._id });
    res.json({ success: true, message: 'Warden deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// ==============================================
// NOTICE MANAGEMENT
// ==============================================
exports.updateNotice = async (req, res, next) => {
  try {
    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    req.app.get("io")?.emit("dataUpdated", { type: "notice_updated", notice_id: notice._id });
    res.json({ success: true, message: 'Notice updated successfully', notice });
  } catch (err) {
    next(err);
  }
};

exports.deleteNotice = async (req, res, next) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    req.app.get("io")?.emit("dataUpdated", { type: "notice_deleted", notice_id: notice._id });
    res.json({ success: true, message: 'Notice deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// ==============================================
// RESET STUDENT PASSWORD
// ==============================================
exports.resetStudentPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    const user = await User.findById(student.user_id);
    if (!user) {
      return res.status(404).json({ success: false, message: "Student login account not found" });
    }

    user.password = "password123";
    await user.save();

    res.json({ success: true, message: "Password reset to password123" });
  } catch (err) {
    next(err);
  }
};

// ==============================================
// GET STUDENT BY ID
// ==============================================
exports.getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate({ path: 'room_id', strictPopulate: false });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Get related data
    const [fees, complaints, gatepasses] = await Promise.all([
      Fee.find({ student_id: req.params.id }).sort({ createdAt: -1 }).limit(10),
      Complaint.find({ student_id: req.params.id }).sort({ createdAt: -1 }).limit(10),
      GatePass.find({ student_id: req.params.id }).sort({ createdAt: -1 }).limit(10),
    ]);

    res.json({
      success: true,
      data: {
        student,
        fees,
        complaints,
        gatepasses,
      }
    });
  } catch (err) {
    console.error('[GET /admin/students/:id]', err.message);
    next(err);
  }
};

// ==============================================
// REPORTS
// ==============================================
exports.getReports = async (req, res, next) => {
  try {
    const { type } = req.query;

    // Return specific report type data
    if (type === 'students') {
      const students = await Student.find({ is_active: true })
        .populate({ path: 'room_id', strictPopulate: false })
        .lean();
      return res.json({ success: true, data: students });
    }

    if (type === 'fees') {
      const fees = await Fee.find({})
        .populate({ path: 'student_id', select: 'name roll_no block room_number', strictPopulate: false })
        .lean();
      return res.json({ success: true, data: fees });
    }

    if (type === 'complaints' || type === 'issues') {
      const complaints = await Complaint.find({})
        .populate({ path: 'student_id', select: 'name roll_no block room_number', strictPopulate: false })
        .lean();
      return res.json({ success: true, data: complaints });
    }

    if (type === 'gatepasses') {
      const passes = await GatePass.find({})
        .populate({ path: 'student_id', select: 'name roll_no block room_number', strictPopulate: false })
        .lean();
      return res.json({ success: true, data: passes });
    }

    // Default: return summary stats
    const [
      totalStudents,
      totalRooms,
      occupiedRooms,
      pendingComplaints,
      pendingPasses,
      paidFees,
      unpaidFees,
      blockOccupancyRaw,
      complaintTrendRaw,
      feeTotalsRaw,
    ] = await Promise.all([
      Student.countDocuments({ is_active: true }),
      Room.countDocuments({}),
      Room.countDocuments({ status: { $in: ['occupied', 'unavailable'] } }),
      Complaint.countDocuments({ status: 'pending' }),
      GatePass.countDocuments({ status: 'pending' }),
      Fee.countDocuments({ status: 'paid' }),
      Fee.countDocuments({ status: { $in: ['pending', 'overdue'] } }),
      Room.aggregate([
        {
          $group: {
            _id: '$block',
            total: { $sum: 1 },
            occupied: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ['$status', 'unavailable'] },
                      { $eq: ['$status', 'occupied'] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Complaint.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Fee.aggregate([
        {
          $group: {
            _id: null,
            collected: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'paid'] },
                  { $ifNull: ['$paid_amount', 0] },
                  0,
                ],
              },
            },
            pending: {
              $sum: {
                $cond: [
                  { $in: ['$status', ['pending', 'overdue', 'partial']] },
                  {
                    $let: {
                      vars: {
                        due: {
                          $subtract: [
                            { $ifNull: ['$total_amount', 0] },
                            { $ifNull: ['$paid_amount', 0] },
                          ],
                        },
                      },
                      in: { $cond: [{ $gt: ['$$due', 0] }, '$$due', 0] },
                    },
                  },
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    // Monthly fee collection (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyFees = await Fee.aggregate([
      { $match: { status: 'paid', paid_at: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            month: { $month: '$paid_at' },
            year: { $year: '$paid_at' }
          },
          total: { $sum: '$total_amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const blockOccupancy = blockOccupancyRaw.map((row) => ({
      block: row._id || 'N/A',
      occupied: Number(row.occupied || 0),
      total: Number(row.total || 0),
    }));
    const complaintTrend = complaintTrendRaw.map((row) => ({
      month: `${monthNames[Math.max(0, Number(row._id?.month || 1) - 1)]} ${row._id?.year || ''}`.trim(),
      count: Number(row.count || 0),
    }));
    const feeTotals = feeTotalsRaw[0] || {};
    const feeCollection = [
      { name: 'Collected', value: Number(feeTotals.collected || 0) },
      { name: 'Pending', value: Number(feeTotals.pending || 0) },
    ];

    res.json({
      success: true,
      data: {
        totalStudents,
        totalRooms,
        occupiedRooms,
        pendingComplaints,
        pendingPasses,
        paidFees,
        unpaidFees,
        monthlyFees,
        blockOccupancy,
        complaintTrend,
        feeCollection,
      }
    });
  } catch (err) {
    console.error('[GET /admin/reports]', err.message);
    next(err);
  }
};

// ==============================================
// REPORTS EXPORT
// ==============================================
exports.exportReport = async (req, res, next) => {
  try {
    const { type = 'students', format = 'csv' } = req.query;
    let data = [];
    let headers = [];

    switch (type) {
      case 'students':
        data = await Student.find().lean();
        headers = ['Name', 'Email', 'Room Number', 'Phone', 'Status', 'Join Date'];
        break;
      case 'fees':
        data = await Fee.find().populate({ path: 'student_id', select: 'name', strictPopulate: false }).lean();
        headers = ['Student', 'Amount', 'Month', 'Status', 'Due Date', 'Paid Date'];
        break;
      case 'complaints':
        data = await Complaint.find().populate({ path: 'student_id', select: 'name', strictPopulate: false }).lean();
        headers = ['Student', 'Category', 'Description', 'Status', 'Priority', 'Date'];
        break;
      case 'rooms':
        data = await Room.find().lean();
        headers = ['Room Number', 'Floor', 'Capacity', 'Occupied', 'Status'];
        break;
      case 'gatepasses':
        data = await GatePass.find()
          .populate({ path: 'student_id', select: 'name roll_no', strictPopulate: false })
          .lean();
        headers = ['Student', 'Roll No', 'Type', 'Status', 'Reason', 'From', 'To'];
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid report type' });
    }

    // Generate CSV
    let csv = headers.join(',') + '\n';
    data.forEach(item => {
      let row = [];
      switch (type) {
        case 'students':
          row = [item.name, item.email, item.room_number, item.phone, item.is_active ? 'Active' : 'Inactive', item.createdAt];
          break;
        case 'fees':
          row = [item.student_id?.name, item.total_amount, item.month, item.status, item.due_date, item.paid_at];
          break;
        case 'complaints':
          row = [item.student_id?.name, item.category, item.description, item.status, item.priority, item.createdAt];
          break;
        case 'rooms':
          row = [item.room_number, item.floor, item.capacity, item.current_occupancy, item.status];
          break;
        case 'gatepasses':
          row = [
            item.student_id?.name,
            item.student_id?.roll_no,
            item.pass_type || item.type,
            item.status,
            item.reason,
            item.departure_time || item.fromDate,
            item.return_time || item.toDate,
          ];
          break;
      }
      csv += row.map(v => `"${v || ''}"`).join(',') + '\n';
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${type}-report-${Date.now()}.csv`);
    res.send(csv);
  } catch (err) {
    console.error('[GET /admin/reports/export]', err.message);
    next(err);
  }
};
