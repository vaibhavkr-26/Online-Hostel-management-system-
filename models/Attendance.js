// models/Attendance.js
const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["present", "absent", "late", "on_leave"],
      required: true,
    },
    marked_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    remarks: {
      type: String,
      maxlength: 200,
    },
    check_in_time: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: "attendance",
  }
);

// Unique index on student_id and date
AttendanceSchema.index({ student_id: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", AttendanceSchema);
