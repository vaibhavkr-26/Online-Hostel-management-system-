// models/index.js  –  loads all models
const User = require("./User");
const Room = require("./Room");
const Student = require("./Student");
const Fee = require("./Fee");
const Complaint = require("./Complaint");
const GatePass = require("./GatePass");
const Attendance = require("./Attendance");
const Notice = require("./Notice");
const Visitor = require("./Visitor");
const Notification = require("./Notification");
const Settings = require("./Settings");
const MessMenu = require("./MessMenu");

module.exports = {
  User,
  Room,
  Student,
  Fee,
  Complaint,
  GatePass,
  Attendance,
  Notice,
  Visitor,
  Notification,
  Settings,
  MessMenu,
};
