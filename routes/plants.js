// Plant Routes
import express from "express";
import multer from "multer";
import {
  identifyPlant,
  getPlantById,
  getAllPlants,
  searchPlants,
  getPlantCareGuide,
} from "../controllers/plantController.js";

const router = express.Router();
const upload = multer();

// AI plant identification (image / features)
router.post("/identify", upload.single("image"), identifyPlant);

// Plant data (public)
router.get("/", getAllPlants);
router.get("/search", searchPlants);
router.get("/:id", getPlantById);
router.get("/:id/care-guide", getPlantCareGuide);

export default router;
