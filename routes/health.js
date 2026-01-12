// Plant Health Assessment Routes
import express from "express"
import {
  assessHealth,
  getAssessmentHistory,
  getAssessmentById,
  getTotalAssessment
} from "../controllers/healthController.js"
import { validateHealthAssessment } from "../middleware/validators.js"
import { optionalAuth } from "../middleware/optionalAuth.js"

const router = express.Router()

// ===============================
// Health assessment
// ===============================
router.post("/assess", optionalAuth, validateHealthAssessment, assessHealth)

// ===============================
// TOTAL (HARUS DI ATAS /:id)
// ===============================
router.get("/total", optionalAuth, getTotalAssessment)

// ===============================
// History
// ===============================
router.get("/history", optionalAuth, getAssessmentHistory)

// ===============================
// Get assessment by ID
// ===============================
router.get("/:id", optionalAuth, getAssessmentById)

export default router
