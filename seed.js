// seed.js - Initialize test data
require("dotenv").config();
const mongoose = require("mongoose");
const { User, Student, Room, Notice, Fee } = require("./models");

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Check if admin exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (!existingAdmin) {
      // Create Admin
      const admin = await User.create({
        name: "Admin User",
        email: "admin@hostilerz.com",
        admin_id: "ADM001",
        password: "admin123",
        role: "admin",
        is_active: true
      });
      console.log("✅ Admin created:", admin.admin_id);
    } else {
      console.log("ℹ️  Admin already exists:", existingAdmin.admin_id);
    }

    // Check if wardens exist
    const existingWarden = await User.findOne({ role: 'warden' });
    if (!existingWarden) {
      // Create Wardens
      const wardens = [
        { name: "Warden Block A", email: "warden.a@hostilerz.com", warden_id: "WRD001", password: "warden123", role: "warden", block: "A", is_active: true },
        { name: "Warden Block B", email: "warden.b@hostilerz.com", warden_id: "WRD002", password: "warden123", role: "warden", block: "B", is_active: true },
      ];
      await User.create(wardens);
      console.log("✅ Wardens created");
    } else {
      console.log("ℹ️  Wardens already exist");
    }

    // Check if test student exists
    const existingStudent = await User.findOne({ roll_no: 'CSE2021001' });
    if (!existingStudent) {
      // Create Test Student User
      const studentUser = await User.create({
        name: "Arjun Mehta",
        email: "arjun@hostilerz.edu",
        roll_no: "CSE2021001",
        password: "password123",
        role: "student",
        is_active: true
      });

      // Create Student Profile
      await Student.create({
        user_id: studentUser._id,
        name: "Arjun Mehta",
        email: "arjun@hostilerz.edu",
        roll_no: "CSE2021001",
        contact: "9876543210",
        course: "B.Tech CSE",
        year: 3,
        is_active: true,
        join_date: new Date("2021-07-15")
      });
      console.log("✅ Test student created:", studentUser.roll_no);
    } else {
      console.log("ℹ️  Test student already exists:", existingStudent.roll_no);
    }

    // Create Rooms
    const existingRooms = await Room.countDocuments();
    if (existingRooms === 0) {
      const rooms = [];
      for (let block of ['A', 'B']) {
        for (let floor = 1; floor <= 3; floor++) {
          for (let num = 1; num <= 5; num++) {
            rooms.push({
              room_number: `${block}${floor}0${num}`,
              block,
              floor,
              capacity: 2,
              current_occupancy: 0,
              status: 'available'
            });
          }
        }
      }
      await Room.insertMany(rooms);
      console.log("✅ Rooms created:", rooms.length);
    } else {
      console.log("ℹ️  Rooms already exist:", existingRooms);
    }

    // Create Sample Notice
    const existingNotices = await Notice.countDocuments();
    if (existingNotices === 0) {
      const admin = await User.findOne({ role: 'admin' });
      await Notice.create({
        title: "Welcome to Hostilerz!",
        content: "Welcome to the hostel management system. Please check all features and report any issues.",
        category: "general",
        priority: "high",
        postedBy: admin?._id,
        targetAudience: "all"
      });
      console.log("✅ Sample notice created");
    }

    console.log("\n🎉 Seed completed successfully!\n");
    console.log("Test Credentials:");
    console.log("================");
    console.log("Admin:   ADM001 / admin123");
    console.log("Warden:  WRD001 / warden123 (Block A)");
    console.log("Student: CSE2021001 / password123");
    console.log("");

    process.exit(0);
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
    process.exit(1);
  }
};

seedData();
