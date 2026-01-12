import fs from "fs"
import path from "path"
import db from "../config/db.js"

const DATASET_DIR = "./datasets/plantvillage/raw"

const parseFolder = (folder) => {
  // format: Plant___Disease
  if (folder.includes("___")) {
    const [plant, disease] = folder.split("___")
    return {
      plant: plant.trim(),
      disease: disease.replace(/_/g, " ").trim(),
    }
  }

  // format: Plant_only (anggap healthy)
  return {
    plant: folder.replace(/_/g, " ").trim(),
    disease: "Healthy",
  }
}


const run = async () => {
  const folders = fs.readdirSync(DATASET_DIR)

  for (const folder of folders) {
    const fullPath = path.join(DATASET_DIR, folder)
    if (!fs.statSync(fullPath).isDirectory()) continue

    const { plant, disease } = parseFolder(folder)
    const images = fs.readdirSync(fullPath)

    for (const img of images) {
      const imgPath = `/datasets/plantvillage/raw/${folder}/${img}`

      await db.query(
        `INSERT INTO plant_images (plant_name, disease_name, image_path)
         VALUES (?, ?, ?)`,
        [plant, disease, imgPath]
      )
    }
  }

  console.log("✅ PlantVillage dataset imported")
  process.exit(0)
}

run()
