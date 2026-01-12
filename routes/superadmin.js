import express from "express";
import {
  getAllAdmins,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  getAdminById
} from "../controllers/superadminController.js";
import {
  getSuperadminActivityLogs
} from "../controllers/systemActivityController.js";
import {
  protect,
  authorizeRoles
} from "../middleware/authMiddleware.js";

// 🔥 TAMBAHKAN IMPORT INI
import { getSystemStats } from "../controllers/systemStatsController.js";

const router = express.Router();

/* ===============================
   ADMIN MANAGEMENT
================================ */

router.get(
  "/admins",
  protect,
  authorizeRoles("superadmin"),
  getAllAdmins
);

router.post(
  "/admins",
  protect,
  authorizeRoles("superadmin"),
  createAdmin
);

router.put(
  "/admins/:id",
  protect,
  authorizeRoles("superadmin"),
  updateAdmin
);

router.delete(
  "/admins/:id",
  protect,
  authorizeRoles("superadmin"),
  deleteAdmin
);

router.get(
  "/admins/:id",
  protect,
  authorizeRoles("superadmin"),
  getAdminById
);

router.get(
  "/system/activity-logs",
  protect,
  authorizeRoles("superadmin"),
  getSuperadminActivityLogs
);

/* ===============================
   SYSTEM STATS (NEW)
   GET /api/superadmin/system/stats
================================ */

router.get(
  "/system/stats",
  protect,
  authorizeRoles("superadmin"),
  getSystemStats
);

export default router;
