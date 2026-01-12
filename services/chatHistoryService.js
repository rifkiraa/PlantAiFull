import db from "../config/db.js";

export const loadSessionContext = async (sessionId) => {
  const [r] = await db.query(
    "SELECT context FROM chat_sessions WHERE id = ?",
    [sessionId]
  );
  return r[0]?.context ? JSON.parse(r[0].context) : {};
};

export const saveSessionContext = async (sessionId, context) => {
  await db.query(
    "UPDATE chat_sessions SET context = ? WHERE id = ?",
    [JSON.stringify(context), sessionId]
  );
};
