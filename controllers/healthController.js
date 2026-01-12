// Health Assessment Controller (Database Version)
import db from "../config/db.js"


/* ===============================
   ACTIVITY LOGGER
================================ */
const logActivity = async ({
  req,
  actorId = null,
  actorRole = "user",
  action,
  icon = "other"
}) => {
  try {
    let actorName = "System"

    if (actorId) {
      const [[user]] = await db.query(
        "SELECT name FROM users WHERE id = ? LIMIT 1",
        [actorId]
      )

      if (user?.name) {
        actorName = user.name
      }
    }

    await db.query(
      `
      INSERT INTO activity_logs
      (actor_id, actor_name, actor_role, action, icon)
      VALUES (?, ?, ?, ?, ?)
      `,
      [
        actorId,
        actorName,
        actorRole,
        action,
        icon
      ]
    )
  } catch (err) {
    console.error("Activity log failed:", err.message)
  }
}
/**
 * ===============================
 * ASSESS KESEHATAN TANAMAN
 * ===============================
 */
export const assessHealth = async (req, res, next) => {
  try {
    const {
      leafColor,
      leafTexture,
      spotsOrPests,
      stemCondition,
      growthPattern,
      soilCondition,
      wateringFrequency,
    } = req.body

    const userId = req.user?.id || null
    /* ===============================
       INISIALISASI NILAI
    =============================== */
    let score = 100
    const issues = []
    const recommendations = []

    /* ===============================
       ANALISIS WARNA DAUN
    =============================== */
    if (leafColor === "yellow") {
      score -= 20
      issues.push("Daun menguning, kemungkinan kelebihan air atau kekurangan nutrisi")
      recommendations.push("Periksa kelembapan tanah dan tambahkan pupuk seimbang")
    } else if (leafColor === "brown") {
      score -= 30
      issues.push("Daun kecoklatan, bisa disebabkan kurang air atau terbakar matahari")
      recommendations.push("Atur jadwal penyiraman dan periksa kondisi akar")
    } else if (leafColor === "pale") {
      score -= 15
      issues.push("Daun pucat menandakan kurang cahaya atau nutrisi")
      recommendations.push("Pindahkan tanaman ke tempat lebih terang atau beri pupuk")
    }

    /* ===============================
       TEKSTUR DAUN
    =============================== */
    if (leafTexture === "wilted") {
      score -= 25
      issues.push("Daun layu akibat stres air atau masalah akar")
      recommendations.push("Siram secukupnya dan pastikan drainase baik")
    } else if (leafTexture === "crispy") {
      score -= 20
      issues.push("Daun kering dan rapuh karena kurang air")
      recommendations.push("Tingkatkan kelembapan dan frekuensi penyiraman")
    } else if (leafTexture === "mushy") {
      score -= 30
      issues.push("Daun lembek menandakan kelebihan air atau jamur")
      recommendations.push("Kurangi penyiraman dan cek busuk akar")
    }

    /* ===============================
       BERCak & HAMA
    =============================== */
    if (spotsOrPests === "spots") {
      score -= 15
      issues.push("Terdapat bercak daun, kemungkinan infeksi jamur")
      recommendations.push("Buang daun terinfeksi dan tingkatkan sirkulasi udara")
    } else if (spotsOrPests === "pests") {
      score -= 25
      issues.push("Ditemukan hama pada tanaman")
      recommendations.push("Gunakan neem oil atau insektisida alami")
    } else if (spotsOrPests === "both") {
      score -= 35
      issues.push("Hama dan bercak ditemukan bersamaan")
      recommendations.push("Isolasi tanaman dan lakukan perawatan intensif")
    }

    /* ===============================
       KONDISI BATANG
    =============================== */
    if (stemCondition === "soft") {
      score -= 25
      issues.push("Batang lunak, indikasi busuk akar")
      recommendations.push("Kurangi penyiraman dan periksa akar")
    } else if (stemCondition === "discolored") {
      score -= 15
      issues.push("Perubahan warna batang, kemungkinan penyakit")
      recommendations.push("Ganti media tanam dan periksa nutrisi")
    }

    /* ===============================
       POLA PERTUMBUHAN
    =============================== */
    if (growthPattern === "stunted") {
      score -= 20
      issues.push("Pertumbuhan terhambat")
      recommendations.push("Pindahkan ke pot lebih besar dan beri pupuk")
    } else if (growthPattern === "leggy") {
      score -= 10
      issues.push("Tanaman tumbuh memanjang")
      recommendations.push("Tambahkan pencahayaan")
    }

    /* ===============================
       KONDISI TANAH
    =============================== */
    if (soilCondition === "dry") {
      score -= 15
      issues.push("Tanah terlalu kering")
      recommendations.push("Buat jadwal penyiraman rutin")
    } else if (soilCondition === "waterlogged") {
      score -= 25
      issues.push("Tanah terlalu basah")
      recommendations.push("Perbaiki drainase tanah")
    }

    /* ===============================
       FREKUENSI PENYIRAMAN
    =============================== */
    if (wateringFrequency === "rarely") {
      score -= 15
      issues.push("Penyiraman terlalu jarang")
      recommendations.push("Siram saat tanah bagian atas mulai kering")
    } else if (wateringFrequency === "daily") {
      score -= 10
      issues.push("Penyiraman terlalu sering")
      recommendations.push("Biarkan tanah mengering sebelum disiram kembali")
    }

    /* ===============================
       NORMALISASI SKOR
    =============================== */
    score = Math.max(0, Math.min(100, score))

    /* ===============================
       STATUS KESEHATAN
    =============================== */
    let status, summary
    if (score >= 80) {
      status = "Sehat"
      summary = "Tanaman dalam kondisi sangat baik 🌱"
    } else if (score >= 50) {
      status = "Perlu Perhatian"
      summary = "Tanaman membutuhkan perhatian tambahan"
    } else {
      status = "Tidak Sehat"
      summary = "Tanaman perlu penanganan segera"
    }

    if (!issues.length) {
      issues.push("Tidak ditemukan masalah signifikan")
      recommendations.push("Lanjutkan perawatan seperti biasa")
    }

    const preventiveCare = [
      "Periksa tanaman setiap minggu",
      "Jaga jadwal penyiraman",
      "Pastikan pencahayaan cukup",
      "Bersihkan daun dari debu",
      "Berikan pupuk saat masa pertumbuhan",
    ]

    /* ===============================
       SIMPAN KE DATABASE (JIKA LOGIN)
    =============================== */
 let assessmentId = null
    if (userId) {
      const [result] = await db.query(
        `
        INSERT INTO plant_health_assessments (
          user_id,
          leaf_color,
          leaf_texture,
          spots_or_pests,
          stem_condition,
          growth_pattern,
          soil_condition,
          watering_frequency,
          status,
          score,
          summary,
          issues,
          recommendations,
          preventive_care
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          userId,
          leafColor,
          leafTexture,
          spotsOrPests,
          stemCondition,
          growthPattern,
          soilCondition,
          wateringFrequency,
          status,
          score,
          summary,
          JSON.stringify(issues),
          JSON.stringify(recommendations),
          JSON.stringify(preventiveCare),
        ]
      )
      assessmentId = result.insertId
    }

    /* ===============================
       RESPONSE
    =============================== */
    if (userId) {
      await logActivity({
        req,
        actorId: userId,
        actorRole: "user",
        action: "Melakukan penilaian kesehatan tanaman",
        icon: "check"
      })
    }

    res.json({
      success: true,
      message: "Penilaian kesehatan tanaman berhasil",
      data: {
        id: assessmentId,
        status,
        score,
        summary,
        issues,
        recommendations,
        preventiveCare,
        createdAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    next(error)
  }
}

/**
 * ===============================
 * RIWAYAT ASSESSMENT
 * ===============================
 */
export const getAssessmentHistory = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return res.json({ success: true, data: [] })
    }

    const [rows] = await db.query(
      `
      SELECT * FROM plant_health_assessments
      WHERE user_id = ?
      ORDER BY created_at DESC
      `,
      [req.user.id]
    )

    const data = rows.map((row) => ({
      ...row,
      issues: JSON.parse(row.issues),
      recommendations: JSON.parse(row.recommendations),
      preventive_care: JSON.parse(row.preventive_care),
    }))

    res.json({
      success: true,
      message: "Riwayat penilaian berhasil diambil",
      data,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * ===============================
 * DETAIL ASSESSMENT BY ID
 * ===============================
 */
export const getAssessmentById = async (req, res, next) => {
  try {
    const assessmentId = req.params.id
    const role = req.user?.role || "guest"
    const userId = req.user?.id

    let query = "SELECT * FROM plant_health_assessments WHERE id = ?"
    let params = [assessmentId]

    if (role !== "admin" && role !== "superadmin") {
      query += " AND user_id = ?"
      params.push(userId)
    }

    const [rows] = await db.query(query, params)

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Data tidak ditemukan atau akses ditolak",
      })
    }

    const assessment = {
      ...rows[0],
      issues: JSON.parse(rows[0].issues),
      recommendations: JSON.parse(rows[0].recommendations),
      preventive_care: JSON.parse(rows[0].preventive_care),
    }

    res.json({
      success: true,
      message: "Detail penilaian berhasil diambil",
      data: assessment,
    })
  } catch (error) {
    next(error)
  }
}

/**
 * ===============================
 * TOTAL ASSESSMENT (COUNT)
 * ===============================
 */
export const getTotalAssessment = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return res.json({
        success: true,
        data: {
          total: 0,
        },
      })
    }

    const [rows] = await db.query(
      "SELECT COUNT(*) AS total FROM plant_health_assessments WHERE user_id = ?",
      [req.user.id]
    )

    res.json({
      success: true,
      data: {
        total: rows[0].total,
      },
    })
  } catch (error) {
    next(error)
  }
}

