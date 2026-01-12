import express from "express";
import {
  getAvatar,
  uploadUserAvatar,
  deleteAvatar,
} from "../controllers/avatarController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadAvatar } from "../middleware/uploadAvatar.js";

const router = express.Router();

router.get("/", protect, getAvatar);
router.post("/", protect, uploadAvatar.single("avatar"), uploadUserAvatar);
router.delete("/", protect, deleteAvatar);

export default router;
