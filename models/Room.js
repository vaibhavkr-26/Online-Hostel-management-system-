// models/Room.js
const mongoose = require("mongoose");

const RoomSchema = new mongoose.Schema(
  {
    room_number: {
      type: String,
      required: true,
      unique: true,
      maxlength: 10,
    },
    block: {
      type: String,
      required: true,
      maxlength: 10,
    },
    floor: {
      type: Number,
      default: 0,
    },
    type: {
      type: String,
      enum: ["single", "double", "triple"],
      default: "double",
    },
    capacity: {
      type: Number,
      required: true,
      default: 2,
    },
    current_occupancy: {
      type: Number,
      default: 0,
    },
    // Reference to students in this room
    occupants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student"
    }],
    status: {
      type: String,
      enum: ["available", "unavailable", "occupied", "maintenance"],
      default: "available",
    },
    monthly_rent: {
      type: Number,
      default: 0.0,
    },
    amenities: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: "rooms",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for students (alias for occupants)
RoomSchema.virtual("students", {
  ref: "Student",
  localField: "_id",
  foreignField: "room_id",
});

module.exports = mongoose.model("Room", RoomSchema);
