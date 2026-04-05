// routes/studentRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");
const ctrl = require("../controllers/studentController");

// All student routes require auth + student role
router.use(protect, authorize("student"));

// Dashboard & Info
router.get("/dashboard",         ctrl.getDashboard);
router.get("/notices",           ctrl.getNotices);
router.get("/notifications",     ctrl.getNotifications);
router.get("/room",              ctrl.getRoom);

// Profile Management
router.get("/profile",           ctrl.getProfile);
router.put("/profile",           ctrl.updateProfile);
router.patch("/profile/password", ctrl.changePassword);
router.post("/upload-photo",     upload.single("photo"), ctrl.uploadPhoto);

// Fees
router.get("/fees",              ctrl.getFees);
router.post("/fees/:id/pay-dummy", ctrl.payFeeDummy);

// Complaints/Issues
router.get("/complaints",        ctrl.getComplaints);
router.get("/issues",            ctrl.getComplaints);
router.post("/complaint",        upload.single("attachment"), ctrl.raiseComplaint);
router.post("/complaints",       upload.single("attachment"), ctrl.raiseComplaint);
router.post("/issues",           upload.single("attachment"), ctrl.raiseComplaint);

// Gate Passes
router.get("/gatepasses",        ctrl.getGatePasses);
router.post("/gatepass",         ctrl.requestGatePass);
router.post("/gatepasses",       ctrl.requestGatePass);
router.delete("/gatepasses/:id", ctrl.cancelGatePass);

// Attendance
router.get("/attendance",        ctrl.getAttendance);

// ID Card
router.get("/idcard",            ctrl.getIdCard);

// Notices
router.patch("/notices/:id/read", ctrl.markNoticeRead);

// Mess Menu
router.get("/mess-menu",         ctrl.getMessMenu);

module.exports = router;
