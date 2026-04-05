// routes/wardenRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/wardenController");

// All warden routes require auth + warden role
router.use(protect, authorize("warden"));

router.get("/overview", ctrl.getOverview);
router.get("/dashboard", ctrl.getOverview); // backward-compatible alias
router.get("/students", ctrl.getBlockStudents);
router.get("/profile", ctrl.getProfile);
router.patch("/profile/password", ctrl.changePassword);

// Gate Pass - Support both ID-based and body-based requests
router.get("/gatepasses", ctrl.getGatePasses);
router.post("/gatepass/approve", ctrl.approveGatePass);
router.post("/gatepass/reject", ctrl.rejectGatePass);
router.patch("/gatepasses/:id/approve", ctrl.approveGatePassById);
router.patch("/gatepasses/:id/reject", ctrl.rejectGatePassById);

// Issues/Complaints
router.get("/issues", ctrl.getIssues);
router.patch("/issues/:id/status", ctrl.updateIssueStatus);
router.patch("/issues/:id/response", ctrl.respondToIssue);

// Attendance
router.get("/attendance", ctrl.getAttendance);
router.post("/attendance", ctrl.markAttendance);

// Visitors
router.get("/visitors", ctrl.getVisitors);
router.post("/visitor", ctrl.addVisitor);
router.post("/visitors", ctrl.addVisitor);
router.put("/visitor/:id/checkout", ctrl.checkoutVisitor);
router.put("/visitors/:id/checkout", ctrl.checkoutVisitor);

// Notices
router.get("/notices", ctrl.getNotices);
router.post("/notices", ctrl.postNotice);

module.exports = router;
