import express from "express";
import {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  updateProfileImage,
  getMe,
  resetPassword,
  updatePasswordWithToken,
  changePassword,
  deleteProfilePhoto,
  googleAuth
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadProfileImage } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", protect, logout);

// 🔐 AUTH CHECK
router.get("/me", protect, getMe);

// 👤 PROFILE DATA
router.get("/profile", protect, getProfile);

// Update profile (name, bio, location, image)
router.put(
  "/profile",
  protect,
  uploadProfileImage.single("image"),
  updateProfile
);


// 🖼️ UPDATE IMAGE ONLY (AUTO)
router.put(
  "/profile/image",
  protect,
  uploadProfileImage.single("image"),
  updateProfileImage
);

router.post("/reset-password", resetPassword);
router.post("/update-password", updatePasswordWithToken);
router.put("/password", protect, changePassword);
router.delete("/profile/photo", protect, deleteProfilePhoto);
router.post("/google", googleAuth);

export default router;
