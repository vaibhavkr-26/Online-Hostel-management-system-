// models/Complaint.js
const mongoose = require("mongoose");

const ComplaintSchema = new mongoose.Schema(
  {
    student_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    category: {
      type: String,
      enum: [
        "maintenance",
        "food",
        "security",
        "cleanliness",
        "electricity",
        "water",
        "internet",
        "electrical",
        "plumbing",
        "furniture",
        "housekeeping",
        "network",
        "other",
      ],
      required: true,
    },
    subject: {
      type: String,
      required: true,
      maxlength: 200,
    },
    title: {
      type: String,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "resolved", "rejected", "closed"],
      default: "pending",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    resolved_at: {
      type: Date,
    },
    resolved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    admin_remarks: {
      type: String,
    },
    response: {
      type: String,
    },
    attachment: {
      type: String,
      maxlength: 255,
    },
    images: [{
      type: String,
    }],
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    room_number: {
      type: String,
    },
    block: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: "complaints",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for student reference
ComplaintSchema.virtual("student", {
  ref: "Student",
  localField: "student_id",
  foreignField: "_id",
  justOne: true,
});

// Alias title to subject if not set
ComplaintSchema.pre("save", function(next) {
  if (!this.title && this.subject) {
    this.title = this.subject;
  }
  next();
});

module.exports = mongoose.model("Complaint", ComplaintSchema);
