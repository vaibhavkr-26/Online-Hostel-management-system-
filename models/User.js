// models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      maxlength: 20,
    },
    role: {
      type: String,
      enum: ["student", "admin", "warden"],
      required: true,
    },
    // Used by students
    roll_no: {
      type: String,
      unique: true,
      sparse: true,
      maxlength: 20,
    },
    // Used by admins
    admin_id: {
      type: String,
      unique: true,
      sparse: true,
      maxlength: 20,
    },
    // Used by wardens
    warden_id: {
      type: String,
      unique: true,
      sparse: true,
      maxlength: 20,
    },
    // Which block the warden manages
    block: {
      type: String,
      maxlength: 10,
    },
    password: {
      type: String,
      required: true,
      maxlength: 255,
    },
    profile_pic: {
      type: String,
      maxlength: 255,
      default: null,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

// Hash password before saving
UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method to compare passwords
UserSchema.methods.comparePassword = async function (plainPassword) {
  if (typeof this.password !== "string") return false;

  const isBcryptHash = this.password.startsWith("$2a$") || this.password.startsWith("$2b$") || this.password.startsWith("$2y$");
  if (!isBcryptHash) {
    return plainPassword === this.password;
  }

  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", UserSchema);
