// config/database.js
const mongoose = require("mongoose");
mongoose.set('strictPopulate', false);
const dns = require("dns");
require("dotenv").config();

// Use Google's DNS servers as fallback for Atlas SRV resolution
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000, // 10 second timeout
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    // Enable debug mode in development
    if (process.env.NODE_ENV === "development") {
      mongoose.set("debug", true);
    }
  } catch (err) {
    console.error("❌ DB Connection Failed:", err.message);
    
    // Provide helpful guidance for common errors
    if (err.message.includes("ECONNREFUSED") || err.message.includes("querySrv")) {
      console.error("\n📋 Troubleshooting tips:");
      console.error("   1. If using Atlas: Try the standard connection string (not SRV)");
      console.error("      Change: mongodb+srv://... → mongodb://...");
      console.error("   2. Check your network/firewall settings");
      console.error("   3. Whitelist your IP in MongoDB Atlas Network Access");
      console.error("   4. Or install MongoDB locally: https://www.mongodb.com/try/download/community\n");
    }
    
    process.exit(1);
  }
};

module.exports = { connectDB, mongoose };
