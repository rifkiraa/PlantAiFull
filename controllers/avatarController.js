import db from "../config/db.js";
import fs from "fs";
import path from "path";

/* ===============================
   GET AVATAR
=============================== */
export const getAvatar = async (req, res, next) => {
  try {
    const [users] = await db.query(
      "SELECT avatar FROM users WHERE id = ?",
      [req.user.id]
    );

    res.json({
      success: true,
      avatar: users[0]?.avatar || null,
    });
  } catch (error) {
    next(error);
  }
};

/* ===============================
   UPLOAD / UPDATE AVATAR
=============================== */
export const uploadUserAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No avatar uploaded",
      });
    }

    const avatarPath = `/uploads/avatars/${req.file.filename}`;

    // Hapus avatar lama
    const [users] = await db.query(
      "SELECT avatar FROM users WHERE id = ?",
      [req.user.id]
    );

    if (users[0]?.avatar) {
      const oldPath = path.join("public", users[0].avatar);
      fs.existsSync(oldPath) && fs.unlinkSync(oldPath);
    }

    await db.query(
      "UPDATE users SET avatar = ? WHERE id = ?",
      [avatarPath, req.user.id]
    );

    res.json({
      success: true,
      message: "Avatar updated successfully",
      avatar: avatarPath,
    });
  } catch (error) {
    next(error);
  }
};

/* ===============================
   DELETE AVATAR
=============================== */
export const deleteAvatar = async (req, res, next) => {
  try {
    const [users] = await db.query(
      "SELECT avatar FROM users WHERE id = ?",
      [req.user.id]
    );

    if (!users[0]?.avatar) {
      return res.status(400).json({
        success: false,
        message: "Avatar not found",
      });
    }

    const filePath = path.join("public", users[0].avatar);
    fs.existsSync(filePath) && fs.unlinkSync(filePath);

    await db.query(
      "UPDATE users SET avatar = NULL WHERE id = ?",
      [req.user.id]
    );

    res.json({
      success: true,
      message: "Avatar deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
