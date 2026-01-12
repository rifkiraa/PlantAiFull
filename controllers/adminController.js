import db from "../config/db.js";
import { logActivity } from "../services/activityLogger.js";

/*
|--------------------------------------------------------------------------
| ADMIN ANALYTICS
|--------------------------------------------------------------------------
| GET /api/admin/analytics
*/
export const getAdminAnalytics = async (req, res) => {
  try {
    // Hanya user biasa
    const [[{ totalUsers }]] = await db.query(
      "SELECT COUNT(*) AS totalUsers FROM users WHERE role NOT IN ('admin','superadmin')"
    );

    const [[{ totalTips }]] = await db.query(
      "SELECT COUNT(*) AS totalTips FROM care_tips"
    );

    const [[{ quickTips }]] = await db.query(
      "SELECT COUNT(*) AS quickTips FROM care_tips WHERE is_quick_tip = 1"
    );

    const [[{ totalChats }]] = await db.query(
        "SELECT COUNT(*) AS totalChats FROM chat_sessions"
    );

    res.json({
      success: true,
      data: {
        totalUsers, // user biasa
        quickTips,
        totalChats
      }
    });
  } catch (err) {
    console.error("Admin analytics error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load analytics"
    });
  }
};

/*
|--------------------------------------------------------------------------
| ADMIN CHARTS
|--------------------------------------------------------------------------
| GET /api/admin/charts
*/
export const getAdminCharts = async (req, res) => {
  try {
    const [byCategory] = await db.query(`
      SELECT category, COUNT(*) AS total
      FROM care_tips
      GROUP BY category
    `);

    res.json({
      success: true,
      data: {
        tipsByCategory: byCategory
      }
    });
  } catch (err) {
    console.error("Admin charts error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load charts"
    });
  }
};

/* ======================
   GET ALL TIPS
====================== */
export const getAllTips = async (req, res) => {
  const [rows] = await db.query(`
    SELECT *
    FROM tips
    ORDER BY created_at DESC
  `);

  res.json({
    success: true,
    data: rows
  });
};

/* ======================
   CREATE TIP
====================== */
export const createTip = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const {
      title,
      content,
      category,
      status,
      difficulty,
      priority,
      tags,
      featured
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO tips
       (title, content, category, status, difficulty, priority, tags, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        content,
        category,
        status || "active",
        difficulty || "beginner",
        priority || "medium",
        tags || null,
        featured ? 1 : 0
      ]
    );

    // 🔥 LOGGING
    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Membuat tip baru: "${title}" (ID: ${result.insertId})`,
        icon: "create"
      });
    }

    res.json({ success: true, id: result.insertId });
  } catch (err) {
    console.error("createTip error:", err);
    res.status(500).json({ message: "Gagal membuat tip" });
  }
};

/* ======================
   UPDATE TIP
====================== */
export const updateTip = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { id } = req.params;
    const {
      title,
      content,
      category,
      status,
      difficulty,
      priority,
      tags,
      featured
    } = req.body;

    await db.query(
      `UPDATE tips SET
        title=?,
        content=?,
        category=?,
        status=?,
        difficulty=?,
        priority=?,
        tags=?,
        featured=?
       WHERE id=?`,
      [
        title,
        content,
        category,
        status,
        difficulty,
        priority,
        tags,
        featured ? 1 : 0,
        id
      ]
    );

    // 🔥 LOGGING
    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Memperbarui tip: "${title}" (ID: ${id})`,
        icon: "edit"
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("updateTip error:", err);
    res.status(500).json({ message: "Gagal memperbarui tip" });
  }
};

/* ======================
   DELETE TIP
====================== */
export const deleteTip = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { id } = req.params;

    await db.query(`DELETE FROM tips WHERE id=?`, [id]);

    // 🔥 LOGGING
    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Menghapus tip dengan ID: ${id}`,
        icon: "delete"
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("deleteTip error:", err);
    res.status(500).json({ message: "Gagal menghapus tip" });
  }
};

/*
|--------------------------------------------------------------------------
| CHAT USAGE TRAFFIC
|--------------------------------------------------------------------------
| GET /api/admin/charts/chat-traffic
*/
export const getChatUsageTraffic = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        DATE(created_at) AS date,
        COUNT(*) AS total
      FROM chat_sessions
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at)
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (err) {
    console.error("Chat usage traffic error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load chat usage traffic"
    });
  }
};

/*
|--------------------------------------------------------------------------
| PLANT HEALTH ASSESSMENT TRAFFIC
|--------------------------------------------------------------------------
| GET /api/admin/charts/health-traffic
*/
export const getPlantHealthTraffic = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        DATE(created_at) AS date,
        COUNT(*) AS total
      FROM plant_health_assessments
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(created_at)
      ORDER BY DATE(created_at)
    `);

    res.json({
      success: true,
      data: rows
    });
  } catch (err) {
    console.error("Plant health traffic error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load plant health traffic"
    });
  }
};

export const getRecentActivity = async (req, res) => {
  try {
    const activities = [];

    // -------- USERS --------
    try {
      const [users] = await db.query(
        "SELECT id, email, created_at FROM users ORDER BY created_at DESC LIMIT 5"
      );
      users.forEach(u => activities.push({
        type: "new_user",
        message: `Pengguna Baru: ${u.email}`,
        timestamp: u.created_at
      }));
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }

    // -------- PLANT HEALTH --------
    try {
      const [plants] = await db.query(
        "SELECT id, summary, created_at FROM plant_health_assessments ORDER BY created_at DESC LIMIT 5"
      );
      plants.forEach(p => activities.push({
        type: "plant_identified",
        message: `Klasifikasi Tanaman: ${p.summary}`,
        timestamp: p.created_at
      }));
    } catch (err) {
      console.error("Failed to fetch plant health assessments:", err);
    }

    // -------- CHAT SESSIONS --------
    try {
      // JOIN chat_sessions dengan users untuk mendapatkan email
      const [chats] = await db.query(
        `SELECT c.id, c.user_id, u.email, c.created_at
         FROM chat_sessions c
         JOIN users u ON u.id = c.user_id
         ORDER BY c.created_at DESC
         LIMIT 5`
      );

      chats.forEach(c => activities.push({
        type: "chat_session",
        message: `${c.email} Memulai sesi chat baru`,
        timestamp: c.created_at
      }));
    } catch (err) {
      console.error("Failed to fetch chat sessions:", err);
    }

    // -------- SORTING & LIMIT --------
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ success: true, data: activities.slice(0, 10) });
  } catch (err) {
    console.error("Unexpected error in getRecentActivity:", err);
    res.status(500).json({ success: false, message: "Failed to fetch recent activity" });
  }
};

