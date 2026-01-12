import multer from "multer";
import path from "path";
import fs from "fs";

const uploadBasePath = path.join(process.cwd(), "public", "uploads", "avatars");

// 🔥 AUTO CREATE DIRECTORY
if (!fs.existsSync(uploadBasePath)) {
  fs.mkdirSync(uploadBasePath, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadBasePath);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith("image/")) {
    cb(new Error("Avatar must be an image"), false);
  } else {
    cb(null, true);
  }
};

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
});
