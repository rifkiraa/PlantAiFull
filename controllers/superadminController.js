import db from "../config/db.js";
import bcrypt from "bcryptjs";

/* =========================
   GET ALL ADMINS
========================= */
export const getAllAdmins = async (req, res) => {
  const [rows] = await db.query(`
    SELECT 
      u.id,
      u.name,
      u.email,
      u.role,
      u.status,
      u.created_at,
      GROUP_CONCAT(p.name) AS permissions
    FROM users u
    LEFT JOIN user_permissions ap ON ap.user_id = u.id
    LEFT JOIN permissions p ON p.id = ap.permission_id
    WHERE u.role IN ('admin')
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `);

  const data = rows.map(row => ({
    ...row,
    permissions: row.permissions
      ? row.permissions.split(",")
      : []
  }));

  res.json({
    success: true,
    data
  });
};

/* =========================
   CREATE ADMIN
========================= */
export const createAdmin = async (req, res) => {
  const { name, email, password, role, status, permissions = [] } = req.body;

  if (!name || !email || !password || !status) {
    return res.status(400).json({
      success: false,
      message: "Data tidak lengkap"
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1️⃣ insert user
    const [result] = await conn.query(
      `
      INSERT INTO users (name, email, password, role, status)
      VALUES (?, ?, ?, ?, ?)
      `,
      [name, email, hashedPassword, role || "admin", status]
    );

    const userId = result.insertId;

    // 2️⃣ insert permissions (jika admin & ada hak akses)
    if (role === "admin" && permissions.length > 0) {
      const [permRows] = await conn.query(
        `
        SELECT id FROM permissions
        WHERE name IN (?)
        `,
        [permissions]
      );

      if (permRows.length) {
        const values = permRows.map(p => [userId, p.id]);

        await conn.query(
          `
          INSERT INTO user_permissions (user_id, permission_id)
          VALUES ?
          `,
          [values]
        );
      }
    }

    await conn.commit();

    res.json({
      success: true,
      message: "Admin berhasil ditambahkan"
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({
      success: false,
      message: "Gagal menambahkan admin"
    });
  } finally {
    conn.release();
  }
};

/* =========================
   UPDATE ADMIN
========================= */
export const updateAdmin = async (req, res) => {
  const { name, email, status } = req.body;

  await db.query(
    `
    UPDATE users
    SET name = ?, email = ?, status = ?
    WHERE id = ? AND role IN ('admin','superadmin')
    `,
    [name, email, status, req.params.id]
  );

  res.json({ success: true });
};

/* =========================
   DELETE ADMIN
========================= */
export const deleteAdmin = async (req, res) => {
  const { id } = req.params;

  // cegah hapus diri sendiri
  if (Number(id) === req.user.id) {
    return res.status(400).json({
      success: false,
      message: "Tidak bisa menghapus akun sendiri"
    });
  }

  await db.query(
    "DELETE FROM users WHERE id = ? AND role != 'superadmin'",
    [id]
  );

  res.json({
    success: true,
    message: "Admin berhasil dihapus"
  });
};

// controllers/superadminController.js
export const getAdminById = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Admin not found" });

    const admin = rows[0];

    res.json({ success: true, data: admin });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
