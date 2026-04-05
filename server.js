// server.js  –  HOSTILERZ Backend Entry Point
require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const { connectDB } = require("./config/database");
require("./models"); // load all models + associations

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const wardenRoutes = require("./routes/wardenRoutes");
const messRoutes = require("./routes/messRoutes");
const noticesRoutes = require("./routes/noticesRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const server = http.createServer(app);

// ── Socket.IO setup ───────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL === "*" ? true : process.env.CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Make io accessible in controllers via req.app.get("io")
app.set("io", io);

// ── Socket.IO connection handler ──────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  /**
   * Client emits "join" with their role + id after login:
   *   { role: "student", id: 12 }          → joins room "student_12"
   *   { role: "admin" }                     → joins room "admin_room"
   *   { role: "warden", block: "A" }        → joins rooms "warden_room" + "warden_A"
   */
  socket.on("join", ({ role, id, block }) => {
    if (role === "student" && id) {
      socket.join(`student_${id}`);
      console.log(`👤 Student ${id} joined their room`);
    } else if (role === "admin") {
      socket.join("admin_room");
      console.log(`🏛  Admin joined admin_room`);
    } else if (role === "warden") {
      socket.join("warden_room");
      if (block) socket.join(`warden_${block}`);
      console.log(`🔑 Warden joined warden_room${block ? ` + warden_${block}` : ""}`);
    }
  });

  socket.on("disconnect", () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });

  // Ping-pong for connection health-check
  socket.on("ping_server", () => socket.emit("pong_server", { time: Date.now() }));
});

// ── Express Middleware ────────────────────────────────────────────────────────

// Security headers for production
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // In development, allow localhost on any port
    if (process.env.NODE_ENV !== 'production') {
      if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        return callback(null, true);
      }
    }
    
    // Check if origin is in CLIENT_URL
    const allowedOrigins = process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['*'];
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};
app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Request logging for production debugging
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// Serve uploaded files statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── API Routes ────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/warden", wardenRoutes);
app.use("/api/mess", messRoutes);
app.use("/api/notices", noticesRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "HOSTILERZ API is running 🚀",
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
  });
});

// ── API 404 handler (must be before frontend catch-all) ──────────────────────
app.all("/api/*", (req, res) => {
  res.status(404).json({ success: false, message: `API route ${req.path} not found.` });
});

// ── Serve React Frontend ─────────────────────────────────────────────────────
// Serve static files from React build
const distPath = path.join(__dirname, "client/dist");
app.use(express.static(distPath));

// Legacy socket client (if needed)
app.get("/hostilerz-socket-client.js", (req, res) => {
  const socketPath = path.join(__dirname, "hostilerz-socket-client.js");
  if (require('fs').existsSync(socketPath)) {
    res.sendFile(socketPath);
  } else {
    res.status(404).json({ success: false, message: "Socket client not found" });
  }
});

// Catch all handler for React Router - serves index.html for all other routes
app.get("*", (req, res) => {
  const indexPath = path.join(distPath, "index.html");
  if (require('fs').existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(500).send("Frontend not built. Run: cd client && npm run build");
  }
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const runExpiryWorker = require("./workers/expiryWorker");

const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`\n🚀 HOSTILERZ Server running on http://localhost:${PORT}`);
    console.log(`📡 Socket.IO ready`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}\n`);

    // Kick off automatic cleanup workers
    runExpiryWorker();
  });
};

start();
