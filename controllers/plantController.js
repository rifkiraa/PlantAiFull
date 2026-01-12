// ==========================
// IDENTIFY PLANT (Camera → Upload → AI Vision)
// ==========================
import { plants } from "../data/plants.js"
import { detectPlantFromImage } from "../services/geminiVision.js"

// ==========================
// IDENTIFY PLANT (Camera → Upload → Gemini Vision → Alias → DB)
// ==========================
export const identifyPlant = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required",
      })
    }

    // 1️⃣ Gemini Vision
    const aiResult = await detectPlantFromImage(req.file.buffer)

    if (!aiResult || !aiResult.commonName) {
      return res.json({
        success: true,
        data: {
          plant: null,
          confidence: 0,
          message: "Plant could not be confidently identified",
        },
      })
    }

    const plantName = aiResult.commonName
    const diseaseName = aiResult.disease || "Healthy"

    // 2️⃣ CARI TANAMAN VIA ALIAS (KUNCI)
    const matchedPlant = await findPlantByAlias(plantName)

    // 3️⃣ AMBIL DATA PENYAKIT
    const [rows] = await db.query(
      `
      SELECT * FROM disease_severity
      WHERE plant_name = ? AND disease_name = ?
      LIMIT 1
      `,
      [plantName, diseaseName]
    )

    const healthData = rows.length
      ? mapDiseaseToHealth(rows[0])
      : {
          plant: plantName,
          disease: diseaseName,
          severity: "unknown",
          severityScore: 40,
          healthScore: 60,
          recommendation: "Monitor plant condition regularly",
        }

    // 4️⃣ DATA TANAMAN FINAL
    const plantData = matchedPlant
      ? await getPlantById(matchedPlant.id)
      : {
          id: "ai-only",
          commonName: plantName,
          scientificName: aiResult.scientificName || "Unknown",
          image: "/ai-plant-placeholder.jpg",
          habitat: "Unknown",
          sunlight: "Unknown",
          watering: "Unknown",
          soil: "Unknown",
          careTips: ["Consult AI assistant for care recommendations"],
        }

    // 5️⃣ RESPONSE (UI TIDAK BERUBAH)
    res.json({
      success: true,
      data: {
        plant: plantData,
        disease: diseaseName,
        confidence: Math.round((aiResult.confidence || 0.85) * 100),
        health: {
          severity: healthData.severity,
          severityScore: healthData.severityScore,
          healthScore: healthData.healthScore,
        },
        recommendation: healthData.recommendation,
        identifiedAt: new Date().toISOString(),
        aiSource: "Gemini Vision + Alias DB",
      },
    })
  } catch (error) {
    next(error)
  }
}

// ==========================
// GET ALL PLANTS
// ==========================
export const getAllPlants = async (req, res, next) => {
  try {
    const { limit = 10, offset = 0 } = req.query

    const [plants] = await db.query(
      `SELECT * FROM plants LIMIT ? OFFSET ?`,
      [Number(limit), Number(offset)]
    )

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total FROM plants`
    )

    res.json({
      success: true,
      data: {
        plants,
        total,
        limit: Number(limit),
        offset: Number(offset),
      },
    })
  } catch (err) {
    next(err)
  }
}


// ==========================
// SEARCH PLANTS
// ==========================
export const searchPlants = async (req, res, next) => {
  try {
    const { q } = req.query

    const [results] = await db.query(
      `
      SELECT DISTINCT p.*
      FROM plants p
      LEFT JOIN plant_aliases a ON p.id = a.plant_id
      WHERE LOWER(p.common_name) LIKE ?
         OR LOWER(p.scientific_name) LIKE ?
         OR LOWER(a.alias_name) LIKE ?
      `,
      [`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`]
    )

    res.json({
      success: true,
      data: {
        plants: results,
        total: results.length,
        query: q,
      },
    })
  } catch (err) {
    next(err)
  }
}

// ==========================
// GET PLANT BY ID
// ==========================
export const getPlantById = (req, res) => {
  const { id } = req.params

  const plant = plants.find((p) => p.id === id)

  if (!plant) {
    return res.status(404).json({
      success: false,
      message: "Plant not found",
    })
  }

  res.json({
    success: true,
    data: plant,
  })
}

// ==========================
// GET PLANT CARE GUIDE
// ==========================
export const getPlantCareGuide = (req, res) => {
  const { id } = req.params

  const plant = plants.find((p) => p.id === id)

  if (!plant) {
    return res.status(404).json({
      success: false,
      message: "Plant not found",
    })
  }

  res.json({
    success: true,
    data: {
      plantId: plant.id,
      plantName: plant.commonName,
      careGuide: {
        sunlight: plant.sunlight,
        watering: plant.watering,
        soil: plant.soil,
        temperature: plant.temperature || "18–24°C",
        humidity: plant.humidity || "Moderate",
        fertilizing: plant.fertilizing || "Monthly",
        repotting: plant.repotting || "Every 1–2 years",
        toxicity: plant.toxicity || "Check before placing near pets",
      },
      tips: plant.careTips,
      commonProblems:
        plant.commonProblems || [
          "Yellow leaves – check watering",
          "Brown tips – increase humidity",
          "Drooping – adjust light or water",
        ],
    },
  })
}
