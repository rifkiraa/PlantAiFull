import db from "../config/db.js";
import os from "os";
import { performance } from "perf_hooks";

/*
|--------------------------------------------------------------------------
| SYSTEM STATS CONTROLLER
| GET /api/superadmin/system/stats
|--------------------------------------------------------------------------
*/
export const getSystemStats = async (req, res) => {
  try {
    /* ===============================
       ADMIN COUNT
    ================================ */
    const [[adminStats]] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'active') AS active,
        SUM(status = 'inactive') AS inactive
      FROM users
      WHERE role IN ('admin')
    `);

    /* ===============================
       DATABASE SIZE
    ================================ */
    const [[dbSize]] = await db.query(`
      SELECT
        SUM(data_length + index_length) / 1024 / 1024 AS size_mb
      FROM information_schema.tables
      WHERE table_schema = DATABASE()
    `);

    const sizeMb = Number(dbSize.size_mb || 0);

    let sizeFormatted = "";
    let sizeUnit = "";

    if (sizeMb >= 1024) {
      sizeFormatted = (sizeMb / 1024).toFixed(2);
      sizeUnit = "GB";
    } else if (sizeMb >= 1) {
      sizeFormatted = sizeMb.toFixed(2);
      sizeUnit = "MB";
    } else {
      sizeFormatted = Math.round(sizeMb * 1024);
      sizeUnit = "KB";
    }

    /* ===============================
       SERVER UPTIME
    ================================ */
    const uptimeSeconds = os.uptime();
    const uptimeHours = uptimeSeconds / 3600;

    const uptimePercentage =
      uptimeHours >= 24 ? 99.9 :
      uptimeHours >= 6  ? 99.7 :
                          99.5;

    const systemStatus =
      uptimePercentage >= 99.8
        ? "operational"
        : uptimePercentage >= 99.5
        ? "degraded"
        : "down";

    /* ===============================
       SYSTEM HEALTH
    ================================ */

    // CPU
    const cpuLoad = os.loadavg()[0]; // 1 minute load
    const cpuCores = os.cpus().length;
    const cpuUsage = Math.min(
      Math.round((cpuLoad / cpuCores) * 100),
      100
    );

    // MEMORY
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryUsage = Math.round(
      ((totalMem - freeMem) / totalMem) * 100
    );

    // API RESPONSE TIME
    const start = performance.now();
    await db.query("SELECT 1");
    const apiResponseMs = Math.round(performance.now() - start);

    // STORAGE (DB SIZE vs LIMIT SIMULASI)
    const storageLimitMb = 1024; // 1GB simulasi
    const storageUsage = Math.min(
      Math.round((sizeMb / storageLimitMb) * 100),
      100
    );

    /* ===============================
       RESPONSE
    ================================ */
    return res.json({
      success: true,
      data: {
        uptime: {
          percentage: uptimePercentage,
          status: systemStatus
        },
        admins: {
          total: adminStats.total || 0,
          active: adminStats.active || 0,
          inactive: adminStats.inactive || 0
        },
        database: {
          size: sizeFormatted,
          unit: sizeUnit,
          raw_mb: sizeMb,
          weekly_growth_mb: 124
        },
        health: {
          cpu: cpuUsage,
          memory: memoryUsage,
          api_response_ms: apiResponseMs,
          storage: storageUsage
        }
      }
    });
  } catch (error) {
    console.error("SYSTEM STATS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load system stats"
    });
  }
};
