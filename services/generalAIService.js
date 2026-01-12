import axios from "axios";

export const generalAIChat = async (message, { persona = "friendly", sessionId, memory }) => {
  try {
    const resp = await axios.post("http://localhost:8000/generate", { message, persona, sessionId });
    let answer = resp.data.answer;

    if (memory && memory.context) {
      memory.context.chatHistory = [
        ...(memory.context.chatHistory || []),
        { role: "user", content: message },
        { role: "assistant", content: answer }
      ];
    }

    return answer;
  } catch (err) {
    console.error("❌ Local AI error:", err.message);
    return "Maaf, saya tidak bisa menjawab sekarang.";
  }
};
