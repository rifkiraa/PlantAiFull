import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { roleGuard } from "../middleware/roleMiddleware.js";
import {
  getAdminAnalytics,
  getAdminCharts,
  getAllTips,
  createTip,
  updateTip,
  deleteTip,
  getChatUsageTraffic,
  getPlantHealthTraffic,
  getRecentActivity // <- import controller baru
} from "../controllers/adminController.js";

const router = express.Router();

// ==========================
// DASHBOARD ACCESS CHECK
// ==========================
router.get(
  "/dashboard",
  protect,
  roleGuard(["admin", "superadmin"]),
  (req, res) => {
    res.json({
      success: true,
      message: "Admin dashboard access granted",
      user: {
        id: req.user.id,
        name: req.user.name,
        role: req.user.role
      }
    });
  }
);

// ==========================
// ANALYTICS (STAT CARDS)
// ==========================
router.get(
  "/analytics",
  protect,
  roleGuard(["admin", "superadmin"]),
  getAdminAnalytics
);

// ==========================
// CHART DATA
// ==========================
router.get(
  "/charts",
  protect,
  roleGuard(["admin", "superadmin"]),
  getAdminCharts
);

// ==========================
// CHAT USAGE TRAFFIC (REAL DB)
// ==========================
router.get(
  "/charts/chat-traffic",
  protect,
  roleGuard(["admin", "superadmin"]),
  getChatUsageTraffic
);

// ==========================
// HEALTH CHECK TRAFFIC
// ==========================
router.get(
  "/charts/health-traffic",
  protect,
  roleGuard(["admin", "superadmin"]),
  getPlantHealthTraffic
);

// ==========================
// TIPS MANAGEMENT (CRUD)
// ==========================
router.get(
  "/tips",
  protect,
  roleGuard(["admin", "superadmin"]),
  getAllTips
);

router.post(
  "/tips",
  protect,
  roleGuard(["admin", "superadmin"]),
  createTip
);

router.put(
  "/tips/:id",
  protect,
  roleGuard(["admin", "superadmin"]),
  updateTip
);

router.delete(
  "/tips/:id",
  protect,
  roleGuard(["admin", "superadmin"]),
  deleteTip
);

// ==========================
// RECENT ACTIVITY
// ==========================
router.get(
  "/recent-activity",
  protect,
  roleGuard(["admin", "superadmin"]),
  getRecentActivity // <- endpoint baru
);

export default router;
