import db from "../config/db.js";
import { logActivity } from "../services/activityLogger.js";

/* ================================
   GET ALL CARE TIPS (GROUPED)
================================ */
export const getAllCareTips = async (req, res) => {
  try {
    const userId = req.user?.id || null;

    const [rows] = await db.query(`
      SELECT
        id,
        title,
        content,
        category,
        difficulty,
        priority,
        tags,
        featured,
        created_at
      FROM tips
      WHERE status = 'active'
      ORDER BY category, priority DESC, created_at DESC
    `);

    const grouped = {};
    for (const row of rows) {
      if (!grouped[row.category]) {
        grouped[row.category] = {
          id: row.category,
          title: capitalize(row.category),
          description: `Tips perawatan tanaman kategori ${row.category}`,
          category: row.category,
          difficulty: row.difficulty,
          tips: [],
        };
      }

      grouped[row.category].tips.push({
        id: row.id,
        title: row.title,
        content: row.content,
        tags: row.tags ? row.tags.split(",").map(t => t.trim()) : [],
        priority: row.priority,
        featured: row.featured,
        difficulty: row.difficulty
      });
    }

    // 🔥 LOG ACTIVITY
    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: "Melihat semua care tips",
        icon: "other",
      });
    }

    res.json(Object.values(grouped));
  } catch (err) {
    console.error("getAllCareTips error:", err);
    res.status(500).json({ message: "Gagal mengambil care tips" });
  }
};

/* ================================
   GET CARE TIPS BY CATEGORY
================================ */
export const getCareTipsByCategory = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { category } = req.params;

    const [rows] = await db.query(
      `
      SELECT id, content
      FROM tips
      WHERE status = 'active'
      AND category = ?
      ORDER BY created_at DESC
      `,
      [category]
    );

    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Melihat tips kategori ${category}`,
        icon: "other",
      });
    }

    res.json(rows.map(r => r.content));
  } catch (err) {
    console.error("getCareTipsByCategory error:", err);
    res.status(500).json({ message: "Gagal mengambil tips kategori" });
  }
};

/* ================================
   QUICK TIPS
================================ */
export const getQuickTips = async (req, res) => {
  try {
    const userId = req.user?.id || null;

    const [rows] = await db.query(`
      SELECT content
      FROM tips
      WHERE status = 'active'
      ORDER BY RAND()
    `);

    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: "Melihat quick tips",
        icon: "other",
      });
    }

    res.json(rows.map(r => r.content));
  } catch (err) {
    console.error("getQuickTips error:", err);
    res.status(500).json({ message: "Gagal mengambil quick tips" });
  }
};

/* ================================
   SEARCH CARE TIPS
================================ */
export const searchCareTips = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { q } = req.query;
    if (!q) return res.json([]);

    const [rows] = await db.query(
      `
      SELECT id, title, content, category
      FROM tips
      WHERE status = 'active'
      AND (title LIKE ? OR content LIKE ?)
      `,
      [`%${q}%`, `%${q}%`]
    );

    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Mencari tips dengan keyword: "${q}"`,
        icon: "other",
      });
    }

    res.json(rows);
  } catch (err) {
    console.error("searchCareTips error:", err);
    res.status(500).json({ message: "Gagal mencari tips" });
  }
};

/* ================================
   MARK TIP AS VIEWED
================================ */
export const markTipAsViewed = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { id } = req.params;

    await db.query(
      `UPDATE tips SET views = IFNULL(views,0) + 1 WHERE id = ?`,
      [id]
    );

    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Melihat tip dengan ID: ${id}`,
        icon: "other",
      });
    }

    res.json({ message: `Tip ${id} telah ditandai dilihat` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menandai tip sebagai dilihat" });
  }
};

/* ================================
   MARK ALL TIPS IN CATEGORY AS VIEWED
================================ */
export const markTipsInCategoryAsViewed = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const { category } = req.params;

    await db.query(
      `UPDATE tips SET views = IFNULL(views,0) + 1 WHERE category = ?`,
      [category]
    );

    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "admin",
        action: `Melihat semua tips di kategori: ${category}`,
        icon: "other",
      });
    }

    res.json({ message: `Semua tips di kategori ${category} sudah ditandai dilihat` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menandai tips kategori sebagai dilihat" });
  }
};

/* ================================
   HELPER
================================ */
function capitalize(str = "") {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
