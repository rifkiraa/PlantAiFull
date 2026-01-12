import jwt from "jsonwebtoken";
import db from "../config/db.js";

const JWT_SECRET =
  process.env.JWT_SECRET || "plant-ai-secret-key-change-in-production";

/* =====================================================
   PROTECT (WAJIB LOGIN)
===================================================== */
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized, token missing"
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const [users] = await db.query(
      "SELECT id, name, email, role, status FROM users WHERE id = ?",
      [decoded.id]
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    const user = users[0];

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated"
      });
    }

    // 🔥 SET USER CONTEXT
    req.user = user;
    req.userId = user.id;
    req.userRole = user.role;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

/* =====================================================
   OPTIONAL AUTH (BOLEH LOGIN / TIDAK)
===================================================== */
export const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    const [users] = await db.query(
      "SELECT id, name, email, role, status FROM users WHERE id = ?",
      [decoded.id]
    );

    if (!users.length || users[0].status !== "active") {
      req.user = null;
      return next();
    }

    req.user = users[0];
    req.userId = users[0].id;
    req.userRole = users[0].role;

    next();
  } catch (error) {
    req.user = null;
    next();
  }
};

/* =====================================================
   ROLE GUARD
===================================================== */
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }
    next();
  };
};
