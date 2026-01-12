import axios from "axios";

export async function generateAIResponseUltraSmart({
  message,
  sessionId
}) {
  try {
    const res = await axios.post("http://localhost:8000/generate", {
      message,
      sessionId
    });

    return {
      answer: res.data.answer,
      confidence: res.data.confidence,
      context: {}
    };
  } catch (err) {
    console.error("❌ Gemini error:", err.message);
    return {
      answer: "Maaf, AI sedang bermasalah. Coba lagi ya 🙏",
      confidence: 0,
      context: {}
    };
  }
}
