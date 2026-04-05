// routes/messRoutes.js
const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const MessMenu = require("../models/MessMenu");

// GET /api/mess/menu - Get current menu (all authenticated users)
router.get("/menu", protect, async (req, res) => {
  try {
    let menu = await MessMenu.findOne({ isActive: true }).sort({ createdAt: -1 });
    
    if (!menu) {
      // Create a default empty menu
      menu = await MessMenu.create({
        weeklyMenu: {
          monday:    { breakfast: '', lunch: '', dinner: '', snacks: '' },
          tuesday:   { breakfast: '', lunch: '', dinner: '', snacks: '' },
          wednesday: { breakfast: '', lunch: '', dinner: '', snacks: '' },
          thursday:  { breakfast: '', lunch: '', dinner: '', snacks: '' },
          friday:    { breakfast: '', lunch: '', dinner: '', snacks: '' },
          saturday:  { breakfast: '', lunch: '', dinner: '', snacks: '' },
          sunday:    { breakfast: '', lunch: '', dinner: '', snacks: '' },
        },
        isActive: true,
      });
    }
    
    res.json({ success: true, data: menu });
  } catch (err) {
    console.error('[GET /api/mess/menu]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/mess/menu - Update menu (admin/warden only)
router.put("/menu", protect, authorize("admin", "warden"), async (req, res) => {
  try {
    const { weeklyMenu, week } = req.body;
    const menuData = weeklyMenu || week; // Support both naming conventions
    
    if (!menuData) {
      return res.status(400).json({ success: false, message: "Menu data is required" });
    }
    
    let menu = await MessMenu.findOne({ isActive: true });
    
    if (!menu) {
      menu = new MessMenu({
        weeklyMenu: menuData,
        isActive: true,
        createdBy: req.user._id,
        updatedBy: req.user._id,
      });
    } else {
      menu.weeklyMenu = menuData;
      menu.updatedBy = req.user._id;
    }
    
    await menu.save();
    
    res.json({ success: true, message: "Menu saved successfully", data: menu });
  } catch (err) {
    console.error('[PUT /api/mess/menu]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/mess/menu - Create/Replace menu (admin only)
router.post("/menu", protect, authorize("admin"), async (req, res) => {
  try {
    const { weeklyMenu, week, effectiveFrom, effectiveTo } = req.body;
    const menuData = weeklyMenu || week;
    
    if (!menuData) {
      return res.status(400).json({ success: false, message: "Menu data is required" });
    }
    
    // Deactivate old menus
    await MessMenu.updateMany({}, { isActive: false });
    
    const menu = await MessMenu.create({
      weeklyMenu: menuData,
      isActive: true,
      effectiveFrom: effectiveFrom || new Date(),
      effectiveTo: effectiveTo || null,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });
    
    res.status(201).json({ success: true, message: "Menu created successfully", data: menu });
  } catch (err) {
    console.error('[POST /api/mess/menu]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
