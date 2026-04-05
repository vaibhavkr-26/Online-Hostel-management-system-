// models/Notice.js
const mongoose = require("mongoose");

const NoticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: true,
    },
    body: {
      type: String,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    target_role: {
      type: String,
      enum: ["all", "student", "warden"],
      default: "all",
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    expires_at: {
      type: Date,
    },
    block: {
      type: String,
    },
    read_by: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    }],
  },
  {
    timestamps: true,
    collection: "notices",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual alias for postedBy
NoticeSchema.virtual("postedBy", {
  ref: "User",
  localField: "created_by",
  foreignField: "_id",
  justOne: true,
});

// Pre-save: copy message to body if not set
NoticeSchema.pre("save", function(next) {
  if (!this.body && this.message) {
    this.body = this.message;
  }
  next();
});

module.exports = mongoose.model("Notice", NoticeSchema);
