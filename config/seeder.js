// config/seeder.js  –  Seeds the DB with minimal sample data for testing
require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { connectDB, mongoose } = require("./database");
require("../models"); // load all models

const {
  User, Room, Student, Fee, Complaint, GatePass, Attendance, Notice, Visitor,
} = require("../models");

const seed = async () => {
  await connectDB();
  console.log("\n🌱 Starting database seed...\n");

  // ── Clear existing data ──────────────────
  await Visitor.deleteMany({});
  await Attendance.deleteMany({});
  await GatePass.deleteMany({});
  await Complaint.deleteMany({});
  await Fee.deleteMany({});
  await Student.deleteMany({});
  await Notice.deleteMany({});
  await Room.deleteMany({});
  await User.deleteMany({});
  console.log("🗑  Cleared existing data");

  // ── 1. Users (1 admin, 1 warden, 1 student) ─────────────────────────────────
  // Use plain password - the User model's pre-save hook will hash it
  const users = await User.create([
    { name: "Rajesh Kumar", role: "admin", admin_id: "ADM001", password: "password123" },
    { name: "Mr. Suresh Nair", role: "warden", warden_id: "WRD001", block: "A", password: "password123" },
    { name: "Arjun Mehta", role: "student", roll_no: "CSE2021001", password: "password123" },
  ]);

  console.log(`✅ Created ${users.length} users`);
  const [admin, warden, studentUser] = users;

  // ── 2. Rooms (1 room) ───────────────────────────────────────────────────────
  const rooms = await Room.create([
    { room_number: "A101", block: "A", floor: 1, type: "double", capacity: 2, current_occupancy: 1, status: "available", monthly_rent: 4500, amenities: ["wifi", "fan", "study_table"] },
  ]);

  console.log(`✅ Created ${rooms.length} room`);
  const [room] = rooms;

  // ── 3. Student Profile (1 student) ──────────────────────────────────────────
  const students = await Student.create([
    { user_id: studentUser._id, roll_no: "CSE2021001", name: "Arjun Mehta", course: "B.Tech CSE", year: 3, contact: "9876543210", email: "arjun@hostilerz.edu", room_id: room._id, guardian_name: "Ramesh Mehta", guardian_contact: "9876543200", join_date: "2021-07-15" },
  ]);

  console.log(`✅ Created ${students.length} student profile`);
  const [student] = students;

  // ── 4. Fee (1 record) ───────────────────────────────────────────────────────
  await Fee.create([
    { student_id: student._id, month: "March 2025", total_amount: 4500, paid_amount: 0, status: "pending", due_date: new Date("2025-03-05") },
  ]);
  console.log("✅ Created 1 fee record");

  // ── 5. Complaint (1 record) ─────────────────────────────────────────────────
  await Complaint.create([
    { student_id: student._id, category: "maintenance", subject: "Leaking tap in bathroom", description: "The tap in bathroom has been leaking for 3 days.", status: "pending", priority: "medium" },
  ]);
  console.log("✅ Created 1 complaint");

  // ── 6. Gate Pass (1 record) ─────────────────────────────────────────────────
  await GatePass.create([
    { student_id: student._id, destination: "Home - Mumbai", reason: "Family function", departure_time: new Date("2025-03-28 08:00"), return_time: new Date("2025-03-30 20:00"), status: "pending", pass_type: "weekend" },
  ]);
  console.log("✅ Created 1 gate pass");

  // ── 7. Attendance (1 record) ────────────────────────────────────────────────
  await Attendance.create([
    { student_id: student._id, date: new Date().toISOString().slice(0, 10), status: "present", marked_by: warden._id },
  ]);
  console.log("✅ Created 1 attendance record");

  // ── 8. Notice (1 record) ────────────────────────────────────────────────────
  await Notice.create([
    { title: "Welcome to Hostilerz!", message: "Welcome to the hostel management system. Please complete your profile.", created_by: admin._id, target_role: "all", pinned: true },
  ]);
  console.log("✅ Created 1 notice");

  // ── 9. Visitor (1 record) ───────────────────────────────────────────────────
  await Visitor.create([
    { student_id: student._id, visitor_name: "Ramesh Mehta", relation: "Father", contact: "9876543200", purpose: "Monthly visit", check_in: new Date(), id_proof_type: "Aadhaar", approved_by: warden._id },
  ]);
  console.log("✅ Created 1 visitor record");

  console.log(`
╔═══════════════════════════════════════════════════════╗
║         🌱 HOSTILERZ DATABASE SEEDED SUCCESSFULLY      ║
╠═══════════════════════════════════════════════════════╣
║  TEST CREDENTIALS (all passwords: password123)        ║
║                                                       ║
║  ADMIN:   identifier = ADM001                         ║
║  WARDEN:  identifier = WRD001  (Block A)              ║
║  STUDENT: identifier = CSE2021001                     ║
╚═══════════════════════════════════════════════════════╝
  `);

  process.exit(0);
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
