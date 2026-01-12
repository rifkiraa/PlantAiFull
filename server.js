// Plant AI - Main Server Entry Point
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Routes
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";
import plantRoutes from "./routes/plants.js";
import healthRoutes from "./routes/health.js";
import careTipsRoutes from "./routes/care-tips.js";
import avatarRoutes from "./routes/avatar.js";
import adminRoutes from "./routes/admin.js";
import superAdminRoutes from "./routes/superadmin.js";

// Middleware
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/logger.js";

// Load env
dotenv.config();

// Fix __dirname (ESM)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

/* =====================================================
   MIDDLEWARE
===================================================== */
const allowedOrigins = [
  "http://localhost:5500",
  "http://localhost:3000",
  "https://accounts.google.com",
];

app.use(
  cors({
    origin: function (origin, callback) {
      // allow non-browser tools (Postman, curl)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

/* =====================================================
   STATIC FRONTEND
===================================================== */
const publicPath = path.join(__dirname, "public");
app.use(express.static(publicPath));

/* =====================================================
   API ROUTES
===================================================== */
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/plants", plantRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/care-tips", careTipsRoutes);
app.use("/api/avatar", avatarRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/superadmin", superAdminRoutes);

// Health check
app.get("/api/health-check", (req, res) => {
  res.json({
    status: "ok",
    message: "Plant AI Backend is running",
    timestamp: new Date().toISOString(),
  });
});

// Uploads
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/* =====================================================
   FRONTEND FALLBACK
===================================================== */
app.get("*", (req, res) => {
  if (req.originalUrl.startsWith("/api")) {
    return res.status(404).json({ message: "API endpoint not found" });
  }
  res.sendFile(path.join(publicPath, "index.html"));
});

/* =====================================================
   ERROR HANDLING
===================================================== */
app.use(notFound);
app.use(errorHandler);

/* =====================================================
   START SERVER
===================================================== */
app.listen(PORT, () => {
  console.log(`🌱 Plant AI Server running on http://localhost:${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
});

export default app;
