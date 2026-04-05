// routes/authRoutes.js
const express = require("express");
const router = express.Router();
const { login, logout, refresh, getMe, changePassword, register } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refresh);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePassword);

module.exports = router;
