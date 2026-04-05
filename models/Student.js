// models/Student.js
const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    roll_no: {
      type: String,
      required: true,
      unique: true,
      maxlength: 20,
    },
    name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    course: {
      type: String,
      required: true,
      maxlength: 100,
    },
    year: {
      type: Number,
      required: true,
    },
    semester: {
      type: Number,
      default: 1,
      min: 1,
      max: 12,
    },
    contact: {
      type: String,
      required: true,
      maxlength: 15,
    },
    email: {
      type: String,
      maxlength: 150,
    },
    guardian_name: {
      type: String,
      maxlength: 100,
    },
    guardian_contact: {
      type: String,
      maxlength: 15,
    },
    address: {
      type: String,
    },
    room_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
    },
    profile_pic: {
      type: String,
      maxlength: 255,
      default: null,
    },
    join_date: {
      type: Date,
      default: Date.now,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "students",
  }
);

module.exports = mongoose.model("Student", StudentSchema);
