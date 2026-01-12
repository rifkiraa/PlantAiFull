import db from "../config/db.js";

/*
|--------------------------------------------------
| SUPERADMIN ACTIVITY LOGS
| GET /api/superadmin/system/activity-logs
|--------------------------------------------------
*/
export const getSuperadminActivityLogs = async (req, res) => {
  try {
    const [logs] = await db.query(`
      SELECT
        id,
        actor_id,
        actor_name,
        actor_role,
        action,
        icon,
        ip_address,
        user_agent,
        endpoint,
        method,
        created_at
      FROM activity_logs
      ORDER BY created_at DESC
      LIMIT 50
    `);

    const admins = [];
    const users = [];

    logs.forEach(log => {
      const mapped = {
        user_name: log.actor_name,
        role: log.actor_role,
        description: log.action,
        type: log.icon,
        created_at: log.created_at,
        meta: {
          user_name: log.actor_name,
          role: log.actor_role,
          action: log.action,
          icon: log.icon,
          ip_address: log.ip_address,
          user_agent: log.user_agent,
          endpoint: log.endpoint,
          method: log.method,
          created_at: log.created_at,
        }
      };

      if (log.actor_role === "admin" || log.actor_role === "superadmin") {
        admins.push(mapped);
      } else {
        users.push(mapped);
      }
    });

    res.json({
      success: true,
      data: { admins, users }
    });
  } catch (error) {
    console.error("ACTIVITY LOG ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load activity logs"
    });
  }
};
