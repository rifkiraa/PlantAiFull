import jwt from "jsonwebtoken";
import axios from "axios";
import nodemailer from "nodemailer";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import path from "path";
import db from "../config/db.js";
import fs from "fs";
import { logActivity } from "../services/activityLogger.js";
import { OAuth2Client } from "google-auth-library";
import { fileURLToPath } from "url";


const JWT_SECRET = process.env.JWT_SECRET || "plant-ai-secret-key";
const JWT_EXPIRES_IN = "7d";
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


/* ======================
   JWT HELPER
====================== */
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/* ======================
   REGISTER (USER)
====================== */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const [exists] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );
    if (exists.length) {
      return res.status(400).json({
        success: false,
        message: "Email sudah terdaftar"
      });
    }

    const hashed = await bcrypt.hash(password, 12);

    const [result] = await db.query(
      `INSERT INTO users (name,email,password,role,status)
       VALUES (?,?,?,'user','active')`,
      [name, email, hashed]
    );

    const user = {
      id: result.insertId,
      name,
      email,
      role: "user",
      status: "active"
    };

    const token = generateToken(user);

    await logActivity({
      req,
      actorId: user.id,
      actorRole: user.role,
      action: "Registrasi akun",
      icon: "person_add"
    });

    res.status(201).json({
      success: true,
      data: { user, token }
    });
  } catch (err) {
    next(err);
  }
};

/* ======================
   LOGIN (ALL ROLES)
====================== */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (!rows.length) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const user = rows[0];

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Akun tidak aktif"
      });
    }

    const token = generateToken(user);

    await logActivity({
      req,
      actorId: user.id,
      actorRole: user.role,
      action: "Login sistem",
      icon: "login"
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status
        },
        token
      }
    });
  } catch (err) {
    next(err);
  }
};

/* ======================
   GET AUTH USER (WAJIB)
====================== */
export const getMe = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, role, status, image
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(401).json({ success: false });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (err) {
    next(err);
  }
};

/* ======================
   GET PROFILE (DATA ONLY)
====================== */
export const getProfile = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, bio, location, image, password_changed_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    res.json({
      success: true,
      data: rows[0]
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res) => {
  try {
    if (req.user) {
      await logActivity({
        req,
        actorId: req.user.id,
        actorRole: req.user.role,
        action: "Logout dari sistem",
        icon: "logout"
      });
    }

    res.json({
      success: true,
      message: "Logout successful"
    });
  } catch {
    res.json({
      success: true,
      message: "Logout successful"
    });
  }
};
/* ======================
   UPDATE PROFILE
====================== */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, bio, location, removeImage } = req.body;
    let imagePath = null;

    // 🔥 VALIDASI MINIMAL
    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Nama wajib diisi",
      });
    }

    // 🔥 JIKA ADA FILE IMAGE UPLOAD
    if (req.file) {
      imagePath = `/uploads/profile/${req.file.filename}`;
    }

    // 🔥 UPDATE (TERMASUK HAPUS IMAGE JIKA removeImage = "true")
    if (removeImage === "true") {
      imagePath = null; // hapus image
    }

    await db.query(
      `UPDATE users 
       SET name = ?, 
           bio = ?, 
           location = ?, 
           image = ?
       WHERE id = ?`,
      [
        name.trim(),
        bio || null,
        location || null,
        imagePath, // bisa null untuk hapus
        req.user.id,
      ]
    );

    // 🔥 AMBIL DATA TERBARU
    const [users] = await db.query(
      `SELECT id, name, email, role, status, bio, location, image, password_changed_at
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    res.json({
      success: true,
      data: users[0],
    });
  } catch (error) {
    next(error);
  }
};

/* ======================
   UPDATE PROFILE IMAGE (AUTO)
====================== */
export const updateProfileImage = async (req, res, next) => {
  try {
    console.log("UPLOAD FILE:", req.file); // 🔥 DEBUG

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File image tidak ditemukan",
      });
    }

    const imagePath = `/uploads/profile/${req.file.filename}`;

    await db.query(
      "UPDATE users SET image = ? WHERE id = ?",
      [imagePath, req.user.id]
    );

    res.json({
      success: true,
      data: {
        image: imagePath,
      },
    });
  } catch (err) {
    next(err);
  }
};


async function saveImageFromUrl(url, filename) {
  const ext = path.extname(url).split("?")[0] || ".jpg";
  const uploadDir = path.join(__dirname, "../uploads/profile");

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filepath = path.join(uploadDir, filename + ext);
  const response = await axios.get(url, { responseType: "arraybuffer" });
  fs.writeFileSync(filepath, response.data);

  // return path relatif untuk disimpan di DB
  return `/uploads/profile/${filename}${ext}`;
}

export const googleAuth = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token)
      return res.status(400).json({ success: false, message: "Google token tidak ditemukan" });

    // 1️⃣ Verify Google token
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { sub, email, name, picture } = payload;

    // 2️⃣ Cari user
    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ? OR google_id = ?",
      [email, sub]
    );

    let user;
    let localImagePath = null;

    if (!rows.length) {
      // 🔹 Download foto Google jika ada
      if (picture) {
        try {
          localImagePath = await saveImageFromUrl(picture, `google-${Date.now()}`);
        } catch (err) {
          console.error("Gagal simpan foto Google:", err);
        }
      }

      // 🔹 Insert user baru
      const [result] = await db.query(
        `INSERT INTO users (name, email, google_id, image, role, status)
         VALUES (?, ?, ?, ?, 'user', 'active')`,
        [name, email, sub, localImagePath]
      );

      user = {
        id: result.insertId,
        name,
        email,
        role: "user",
        status: "active",
        image: localImagePath,
      };

      await logActivity({
        req,
        actorId: user.id,
        actorRole: "user",
        action: "Registrasi via Google",
        icon: "person_add",
      });
    } else {
      user = rows[0];

      // 🔒 Cek status
      if (user.status !== "active")
        return res.status(403).json({ success: false, message: "Akun tidak aktif" });

      // 🔹 Jika user belum punya image, download foto Google
      if (!user.image && picture) {
        try {
          localImagePath = await saveImageFromUrl(picture, `google-${Date.now()}`);
          await db.query("UPDATE users SET image = ? WHERE id = ?", [localImagePath, user.id]);
          user.image = localImagePath;
        } catch (err) {
          console.error("Gagal update foto Google:", err);
        }
      }

      await logActivity({
        req,
        actorId: user.id,
        actorRole: user.role,
        action: "Login via Google",
        icon: "login",
      });
    }

    // 3️⃣ Generate JWT
    const jwtToken = generateToken(user);

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          image: user.image,
        },
        token: jwtToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteProfilePhoto = async (req, res, next) => {
  try {
    // Ambil path foto lama
    const [users] = await db.query(
      "SELECT image FROM users WHERE id = ?",
      [req.user.id]
    );
    const oldImage = users[0]?.image;

    // Hapus file fisik jika ada
    if (oldImage) {
      const filePath = path.join(process.cwd(), oldImage); // full path
      fs.unlink(filePath, (err) => {
        if (err) console.warn("Gagal menghapus file fisik:", err.message);
      });
    }

    // Hapus field image di database
    await db.query("UPDATE users SET image = NULL WHERE id = ?", [req.user.id]);

    res.json({
      success: true,
      message: "Foto profil berhasil dihapus",
      data: { image: null },
    });
  } catch (err) {
    next(err);
  }
};

/* ======================
   CHANGE PASSWORD
====================== */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!newPassword || newPassword.trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password baru minimal 6 karakter",
      });
    }

    const [users] = await db.query(
      "SELECT password FROM users WHERE id = ?",
      [req.user.id]
    );

    const user = users[0];

    // 🔥 Jika password belum ada (Google user) langsung set password baru
    if (!user.password) {
      const hashed = await bcrypt.hash(newPassword, 12);

      await db.query(
        "UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?",
        [hashed, req.user.id]
      );

      return res.json({
        success: true,
        message: "Password berhasil dibuat",
      });
    }

    // 🔒 User biasa → cek currentPassword
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Current password salah",
      });
    }

    const hashed = await bcrypt.hash(newPassword, 12);

    await db.query(
      "UPDATE users SET password = ?, password_changed_at = NOW() WHERE id = ?",
      [hashed, req.user.id]
    );

    res.json({
      success: true,
      message: "Password berhasil diperbarui",
    });
  } catch (err) {
    next(err);
  }
};

/* ======================
   RESET PASSWORD (KIRIM LINK)
====================== */
export const resetPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email wajib diisi" });

    const [users] = await db.query("SELECT id, email FROM users WHERE email = ?", [email]);
    if (!users.length) return res.status(404).json({ success: false, message: "User tidak ditemukan" });

    const user = users[0];

    // Buat token random
    const token = crypto.randomBytes(32).toString("hex");
    const expiry = Date.now() + 3600 * 1000; // 1 jam

    // Simpan token & expiry ke DB
    await db.query("UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?", [token, expiry, user.id]);

    // Kirim email
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password.html?token=${token}&email=${encodeURIComponent(email)}`;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Reset Password",
      html: `<div style="font-family: Arial, sans-serif; background-color: #f7f7f7; padding: 30px;">
  <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 40px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); text-align: center;">
    <h2 style="color: #333333;">Reset Password</h2>
    <p style="color: #555555; font-size: 16px; line-height: 1.5;">
      Klik tombol di bawah ini untuk mereset password Anda.  
      Link berlaku <strong>1 jam</strong> saja.
    </p>
    <a href="${resetLink}" 
       style="display: inline-block; padding: 15px 25px; margin-top: 20px; font-size: 16px; color: #ffffff; background-color: #4CAF50; text-decoration: none; border-radius: 5px; transition: background-color 0.3s;">
      Reset Password
    </a>
    <p style="margin-top: 30px; color: #999999; font-size: 12px;">
      Jika Anda tidak meminta reset password, abaikan email ini.
    </p>
  </div>
</div>
`
    });

    res.json({ success: true, message: "Reset link sudah dikirim ke email Anda" });

  } catch (err) {
    console.error(err);
    next(err);
  }
};

/* ======================
   UPDATE PASSWORD DARI TOKEN
====================== */
export const updatePasswordWithToken = async (req, res, next) => {
  try {
    const { email, token, newPassword } = req.body;

    if (!email || !token || !newPassword) {
      return res.status(400).json({ success: false, message: "Email, token, dan password baru wajib diisi" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: "Password minimal 6 karakter" });
    }

    const [users] = await db.query(
      "SELECT id, reset_token, reset_token_expiry FROM users WHERE email = ?",
      [email]
    );

    if (!users.length) return res.status(404).json({ success: false, message: "User tidak ditemukan" });

    const user = users[0];

    if (!user.reset_token || user.reset_token !== token || user.reset_token_expiry < Date.now()) {
      return res.status(400).json({ success: false, message: "Token tidak valid atau sudah kadaluarsa" });
    }

    const hashed = await bcrypt.hash(newPassword, 12);

    // Update password & hapus token
    await db.query(
      "UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL, password_changed_at = NOW() WHERE id = ?",
      [hashed, user.id]
    );

    res.json({ success: true, message: "Password berhasil diubah" });

  } catch (err) {
    next(err);
  }
};
