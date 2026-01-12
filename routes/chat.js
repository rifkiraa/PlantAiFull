import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  sendMessage,
  getChatSessions,
  getChatMessages,
  createChatSession,
  deleteChatSession,
} from "../controllers/chatController.js";

const router = express.Router();

// ===============================
// Chat AI
// ===============================

// kirim pesan ke AI
router.post("/", protect, sendMessage);

// ===============================
// Chat Sessions
// ===============================

// ambil daftar session (sidebar)
router.get("/sessions", protect, getChatSessions);

// buat session baru
router.post("/sessions", protect, createChatSession);

// ambil isi chat per session
router.get("/sessions/:id/messages", protect, getChatMessages);

// hapus session
router.delete("/sessions/:id", protect, deleteChatSession);

export default router;
