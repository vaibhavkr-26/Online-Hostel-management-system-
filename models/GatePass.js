// models/GatePass.js
const mongoose = require("mongoose");

const GatePassSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    destination: {
      type: String,
      required: true,
      maxlength: 200,
    },
    reason: {
      type: String,
      required: true,
    },
    departure_time: {
      type: Date,
      required: true,
    },
    return_time: {
      type: Date,
      required: true,
    },
    actual_return_time: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "returned", "used", "expired"],
      default: "pending",
    },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approved_at: {
      type: Date,
    },
    rejected_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    rejection_reason: {
      type: String,
    },
    warden_remarks: {
      type: String,
    },
    qr_code: {
      type: String,
    },
    qr_token: {
      type: String,
      unique: true,
      sparse: true,
      maxlength: 100,
    },
    pass_code: {
      type: String,
    },
    pass_type: {
      type: String,
      enum: ["day", "overnight", "weekend", "medical", "emergency"],
      default: "day",
    },
  },
  {
    timestamps: true,
    collection: "gate_passes",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Auto-generate passCode before save
GatePassSchema.pre("save", function(next) {
  if (!this.pass_code) {
    this.pass_code = "GP-" + Date.now().toString().slice(-6);
  }
  next();
});

// Virtual alias for student
GatePassSchema.virtual("student", {
  ref: "Student",
  localField: "student_id",
  foreignField: "_id",
  justOne: true,
});

module.exports = mongoose.model("GatePass", GatePassSchema);
