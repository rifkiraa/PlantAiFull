import db from "../config/db.js";

/**
 * ===============================
 * ACTIVITY LOGGER SERVICE
 * ===============================
 * Table: activity_logs
 *
 * actor_id
 * actor_name
 * actor_role
 * action
 * icon
 * ip_address
 * user_agent
 * endpoint
 * method
 * created_at
 */

export const logActivity = async ({
  req = null,
  actorId = null,
  actorRole = "user",
  action,
  icon = "other",
}) => {
  try {
    let actorName = "System";

    /* ===============================
       AMBIL NAMA AKTOR
    =============================== */
    if (actorId) {
      const [[user]] = await db.query(
        "SELECT name FROM users WHERE id = ? LIMIT 1",
        [actorId]
      );
      if (user?.name) actorName = user.name;
    }

    /* ===============================
       AMBIL DATA REQUEST
    =============================== */
    const ipAddress =
      req?.headers["x-forwarded-for"]?.split(",")[0] ||
      req?.socket?.remoteAddress ||
      null;

    const userAgent = req?.headers["user-agent"] || null;
    const endpoint = req?.originalUrl || null;
    const method = req?.method || null;

    /* ===============================
       INSERT ACTIVITY LOG
    =============================== */
    await db.query(
      `
      INSERT INTO activity_logs
      (
        actor_id,
        actor_name,
        actor_role,
        action,
        icon,
        ip_address,
        user_agent,
        endpoint,
        method
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        actorId,
        actorName,
        actorRole,
        action,
        icon,
        ipAddress,
        userAgent,
        endpoint,
        method,
      ]
    );
  } catch (err) {
    // logging error TIDAK BOLEH mematikan flow utama
    console.error("Activity log failed:", err.message);
  }
};

export default logActivity;
