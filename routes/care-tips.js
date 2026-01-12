import express from "express";
import {
  getAllCareTips,
  getCareTipsByCategory,
  getQuickTips,
  searchCareTips,
  markTipAsViewed,
  markTipsInCategoryAsViewed,
} from "../controllers/careTipsController.js";

const router = express.Router();

router.get("/", getAllCareTips);
router.get("/quick", getQuickTips);
router.get("/search", searchCareTips);
router.get("/category/:category", getCareTipsByCategory);
router.post("/tips/:id/view", markTipAsViewed);
router.post("/tips/category/:category/view", markTipsInCategoryAsViewed);

export default router;
