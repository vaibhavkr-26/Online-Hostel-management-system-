// models/Visitor.js
const mongoose = require("mongoose");

const VisitorSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    visitor_name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    relation: {
      type: String,
      required: true,
      maxlength: 50,
    },
    contact: {
      type: String,
      required: true,
      maxlength: 15,
    },
    purpose: {
      type: String,
    },
    check_in: {
      type: Date,
      default: Date.now,
    },
    check_out: {
      type: Date,
    },
    id_proof_type: {
      type: String,
      maxlength: 50,
    },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    collection: "visitors",
  }
);

module.exports = mongoose.model("Visitor", VisitorSchema);
