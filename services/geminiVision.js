import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const model = genAI.getGenerativeModel({
  model: "gemini-1.5-pro",
})

export const detectPlantFromImage = async (imageBuffer) => {
  const prompt = `
You are a plant identification expert.

From this image:
1. Identify the plant name (common name).
2. Give scientific name if possible.
3. Respond ONLY in JSON format like:

{
  "commonName": "",
  "scientificName": "",
  "confidence": 0-100
}
`

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: imageBuffer.toString("base64"),
        mimeType: "image/jpeg",
      },
    },
  ])

  const text = result.response.text()

  // 🛡️ SAFE JSON PARSE
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
