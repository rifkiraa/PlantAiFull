import db from "../config/db.js";

export const logActivity = async ({
  actorId = null,
  actorName,
  actorRole,
  action,
  icon = "other"
}) => {
  try {
    await db.query(`
      INSERT INTO activity_logs
      (actor_id, actor_name, actor_role, action, icon)
      VALUES (?, ?, ?, ?, ?)
    `, [actorId, actorName, actorRole, action, icon]);
  } catch (err) {
    console.error("ACTIVITY LOG FAILED:", err);
  }
};
