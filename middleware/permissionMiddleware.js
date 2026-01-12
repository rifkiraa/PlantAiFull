import db from "../config/db.js";

export const authorizePermissions = (...requiredPermissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      // 🔥 SUPERADMIN = FULL ACCESS
      if (req.user.role === "superadmin") return next();

      // hanya admin yang pakai permission
      if (req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "Access denied" });
      }

      // ambil permission langsung dari user_permissions
      const [rows] = await db.query(
        `
        SELECT p.name
        FROM user_permissions up
        JOIN permissions p ON p.id = up.permission_id
        WHERE up.user_id = ?
        `,
        [req.user.id]
      );

      const userPermissions = rows.map(p => p.name);

      // jika admin punya "all", semua permission otomatis diizinkan
      const allowed =
        userPermissions.includes("all") ||
        requiredPermissions.every(permission => userPermissions.includes(permission));

      if (!allowed) {
        return res.status(403).json({ success: false, message: "Permission denied" });
      }

      // inject permission ke request (opsional)
      req.user.permissions = userPermissions;

      next();
    } catch (error) {
      console.error("Permission middleware error:", error);
      res.status(500).json({ success: false, message: "Permission check failed" });
    }
  };
};
