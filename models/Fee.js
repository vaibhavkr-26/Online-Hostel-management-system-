// models/Fee.js
const mongoose = require("mongoose");

const FeeSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    month: {
      type: String,
      required: true,
      maxlength: 20,
    },
    total_amount: {
      type: Number,
      required: true,
    },
    paid_amount: {
      type: Number,
      default: 0.0,
    },
    status: {
      type: String,
      enum: ["paid", "pending", "overdue", "partial"],
      default: "pending",
    },
    due_date: {
      type: Date,
      required: true,
    },
    payment_date: {
      type: Date,
    },
    payment_method: {
      type: String,
      enum: ["cash", "online", "upi", "cheque"],
    },
    transaction_id: {
      type: String,
      maxlength: 100,
    },
    late_fine: {
      type: Number,
      default: 0.0,
    },
    remarks: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: "fees",
  }
);

module.exports = mongoose.model("Fee", FeeSchema);
