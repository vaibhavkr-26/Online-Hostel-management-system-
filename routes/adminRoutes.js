// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/adminController");

// All admin routes require auth + admin role
router.use(protect, authorize("admin"));

// Dashboard
router.get("/dashboard", ctrl.getDashboard);

// Students
router.get("/students", ctrl.getStudents);
router.get("/students/:id", ctrl.getStudentById);  // GET single student
router.post("/students", ctrl.createStudent);
router.post("/students/allot-room", ctrl.allotRoomByRollNo);
router.put("/students/allot-room", ctrl.allotRoomByRollNo);
router.post("/student/allot-room", ctrl.allotRoomByRollNo);
router.put("/student/allot-room", ctrl.allotRoomByRollNo);
router.post("/student", ctrl.createStudent);
router.put("/students/:id", ctrl.updateStudent);
router.put("/student/:id", ctrl.updateStudent);
router.patch("/students/:id/reset-password", ctrl.resetStudentPassword);
router.delete("/students/:id", ctrl.deleteStudent);
router.delete("/student/:id", ctrl.deleteStudent);

// Rooms
router.get("/rooms", ctrl.getRooms);
router.post("/rooms", ctrl.createRoom);
router.post("/room", ctrl.createRoom);
router.put("/rooms/:id", ctrl.updateRoom);
router.delete("/rooms/:id", ctrl.deleteRoom);

// Complaints/Issues
router.get("/complaints", ctrl.getComplaints);
router.get("/issues", ctrl.getComplaints);
router.put("/complaints/:id", ctrl.updateComplaint);
router.put("/complaint/:id", ctrl.updateComplaint);
router.put("/issues/:id", ctrl.updateComplaint);

// Fees
router.get("/fees", ctrl.getFees);
router.post("/fees", ctrl.createFee);
router.post("/fees/send-reminder", ctrl.sendBulkFeeReminders);
router.put("/fees/:id", ctrl.updateFee);
router.put("/fee/:id", ctrl.updateFee);
router.post("/fees/generate", ctrl.generateMonthlyFees);
router.post("/fees/:id/reminder", ctrl.sendFeeReminderToStudent);
router.post("/fee-reminder", ctrl.sendFeeReminder);

// Notices
router.get("/notices", ctrl.getNotices);
router.post("/notices", ctrl.postNotice);
router.post("/notice", ctrl.postNotice);
router.put("/notices/:id", ctrl.updateNotice);
router.delete("/notices/:id", ctrl.deleteNotice);

// Warden management
router.get("/wardens", ctrl.getWardens);
router.post("/wardens", ctrl.createWarden);
router.post("/warden", ctrl.createWarden);
router.put("/wardens/:id", ctrl.updateWarden);
router.delete("/wardens/:id", ctrl.deleteWarden);

// Reports
router.get("/reports", ctrl.getReports);
router.get("/reports/export", ctrl.exportReport);

// Settings
router.get("/settings", ctrl.getSettings);
router.put("/settings", ctrl.updateSettings);

module.exports = router;
