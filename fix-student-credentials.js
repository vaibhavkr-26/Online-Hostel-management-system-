// fix-student-credentials.js - Update student credentials to match README
require("dotenv").config();
const mongoose = require("mongoose");
const { User, Student } = require("./models");

async function fixStudentCredentials() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB\n");

    console.log("🔍 Checking for existing students...\n");

    // Find old student
    const oldStudent = await User.findOne({ roll_no: 'STU001' });
    if (oldStudent) {
      console.log("Found old student: STU001");
      console.log("  Deleting old student user...");
      await User.deleteOne({ _id: oldStudent._id });
      await Student.deleteOne({ user_id: oldStudent._id });
      console.log("  ✅ Old student deleted");
    }

    // Check if CSE2021001 already exists
    const existingStudent = await User.findOne({ roll_no: 'CSE2021001' });
    
    if (existingStudent) {
      console.log("\n✅ Student CSE2021001 already exists!");
      console.log("  Name:", existingStudent.name);
      console.log("  Email:", existingStudent.email);
      console.log("\nNo changes needed.");
    } else {
      console.log("\n📝 Creating new student with correct credentials...");
      
      // Create new student user
      const studentUser = await User.create({
        name: "Arjun Mehta",
        email: "arjun@hostilerz.edu",
        roll_no: "CSE2021001",
        password: "password123",
        role: "student",
        is_active: true
      });

      // Create student profile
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

      console.log("✅ Student created successfully!");
    }

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  ✅ STUDENT CREDENTIALS READY");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("\nLogin as Student:");
    console.log("  URL: http://localhost:5173/login/student");
    console.log("  Roll No: CSE2021001");
    console.log("  Password: password123");
    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

fixStudentCredentials();
