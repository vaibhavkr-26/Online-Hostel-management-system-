// models/Settings.js
const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    // Appearance
    darkMode: { type: Boolean, default: true },

    // Notifications
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    feeReminders: { type: Boolean, default: true },
    reminderDays: { type: Number, default: 7, min: 1, max: 30 },

    // Security & Approvals
    autoApproveGatePass: { type: Boolean, default: false },

    // System
    maintenanceMode: { type: Boolean, default: false },
    maxRoomCapacity: { type: Number, default: 3, min: 1, max: 6 },

    // Meta (track last update)
    updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { 
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "settings"
  }
);

// Ensure only one settings document exists (singleton pattern)
settingsSchema.statics.getInstance = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model("Settings", settingsSchema);
