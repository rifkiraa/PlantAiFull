import db from "../config/db.js";
import { generateAIResponseUltraSmart } from "../services/aiService.js";
import { logActivity } from "../services/activityLogger.js";

/* ===============================
   SEND MESSAGE
================================ */
export const sendMessage = async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user?.id || null;
    const userRole = req.user?.role || "user";

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Pesan tidak boleh kosong",
      });
    }

    let activeSessionId = sessionId;

    /* ===============================
       BUAT SESSION JIKA BELUM ADA
    =============================== */
    if (!activeSessionId) {
      const [r] = await db.query(
        "INSERT INTO chat_sessions (user_id, title) VALUES (?, 'New Chat')",
        [userId]
      );
      activeSessionId = r.insertId;

      await logActivity({
        actorId: userId,
        actorRole: userRole,
        action: "Membuat sesi chat baru",
        icon: "create",
      });
    }

    /* ===============================
       SIMPAN PESAN USER
    =============================== */
    await db.query(
      "INSERT INTO chat_messages (session_id, sender, message) VALUES (?, 'user', ?)",
      [activeSessionId, message]
    );

    /* ===============================
       SET JUDUL OTOMATIS
    =============================== */
    await db.query(
      `
      UPDATE chat_sessions
      SET title = ?
      WHERE id = ? AND (title IS NULL OR title = 'New Chat')
      `,
      [message.slice(0, 30), activeSessionId]
    );

    /* ===============================
       AI RESPONSE
    =============================== */
    const ai = await generateAIResponseUltraSmart({
      message,
      sessionId: activeSessionId,
    });

    await db.query(
      "INSERT INTO chat_messages (session_id, sender, message) VALUES (?, 'ai', ?)",
      [activeSessionId, ai.answer]
    );

    await logActivity({
      actorId: userId,
      actorRole: userRole,
      action: "Mengirim pesan ke AI",
      icon: "other",
    });

    res.json({
      success: true,
      sessionId: activeSessionId,
      answer: ai.answer,
      confidence: ai.confidence,
    });
  } catch (err) {
    next(err);
  }
};

/* ===============================
   GET CHAT SESSIONS
================================ */
export const getChatSessions = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;

    const [rows] = await db.query(
      `
      SELECT 
        s.id,
        COALESCE(s.title, 'New Chat') AS title,
        COUNT(m.id) AS messageCount
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON m.session_id = s.id
      WHERE s.user_id ${userId ? "= ?" : "IS NULL"}
      GROUP BY s.id
      ORDER BY s.created_at DESC
      `,
      userId ? [userId] : []
    );

    res.json({
      success: true,
      data: rows.map(r => ({
        id: r.id,
        title: r.title,
        messages: Array(Number(r.messageCount || 0)).fill({}),
      })),
    });
  } catch (err) {
    next(err);
  }
};

/* ===============================
   GET CHAT MESSAGES
================================ */
export const getChatMessages = async (req, res, next) => {
  try {
    const sessionId = req.params.id;

    const [rows] = await db.query(
      `
      SELECT sender, message, created_at
      FROM chat_messages
      WHERE session_id = ?
      ORDER BY created_at ASC
      `,
      [sessionId]
    );

    res.json({
      success: true,
      data: rows.map(r => ({
        role: r.sender === "ai" ? "assistant" : "user",
        content: r.message,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
};

/* ===============================
   CREATE CHAT SESSION
================================ */
export const createChatSession = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const userRole = req.user?.role || "user";

    const [r] = await db.query(
      "INSERT INTO chat_sessions (user_id, title) VALUES (?, 'New Chat')",
      [userId]
    );

    await logActivity({
      actorId: userId,
      actorRole: userRole,
      action: "Membuat sesi chat baru",
      icon: "create",
    });

    res.json({
      success: true,
      data: {
        id: r.insertId,
        title: "New Chat",
        messages: [],
      },
    });
  } catch (err) {
    next(err);
  }
};

/* ===============================
   DELETE CHAT SESSION
================================ */
export const deleteChatSession = async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user?.id || null;
    const userRole = req.user?.role || "user";

    const [rows] = await db.query(
      `
      SELECT id FROM chat_sessions
      WHERE id = ? AND user_id ${userId ? "= ?" : "IS NULL"}
      `,
      userId ? [sessionId, userId] : [sessionId]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Chat tidak ditemukan atau akses ditolak",
      });
    }

    await db.query("DELETE FROM chat_messages WHERE session_id = ?", [sessionId]);
    await db.query("DELETE FROM chat_sessions WHERE id = ?", [sessionId]);

    await logActivity({
      actorId: userId,
      actorRole: userRole,
      action: "Menghapus sesi chat",
      icon: "delete",
    });

    res.json({
      success: true,
      message: "Chat berhasil dihapus",
    });
  } catch (err) {
    next(err);
  }
};
