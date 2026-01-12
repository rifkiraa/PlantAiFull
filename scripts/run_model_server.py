import os
import json
import time
from flask import Flask, request, jsonify
from dotenv import load_dotenv
import google.generativeai as genai

# ================= INIT =================
load_dotenv()

app = Flask(__name__)

genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

MODEL_NAME = "gemini-2.5-flash-lite"
KNOWLEDGE_FILE = "knowledge.json"

MAX_HISTORY = 3
REQUEST_COOLDOWN = 2

sessions = {}
last_request = {}

model = genai.GenerativeModel(MODEL_NAME)


# ================= UTIL =================
def load_knowledge():
    if os.path.exists(KNOWLEDGE_FILE):
        with open(KNOWLEDGE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"base_knowledge": "", "link_knowledge": []}


def build_prompt(session_id, user_message):
    knowledge = load_knowledge()
    history = sessions.get(session_id, [])

    prompt = ""

    if knowledge["base_knowledge"]:
        prompt += knowledge["base_knowledge"] + "\n\n"

    if knowledge["link_knowledge"]:
        prompt += "Referensi:\n"
        for l in knowledge["link_knowledge"]:
            prompt += f"- {l}\n"
        prompt += "\n"

    for h in history[-MAX_HISTORY:]:
        prompt += f"User: {h['user']}\nBot: {h['bot']}\n"

    prompt += f"User: {user_message}\nBot:"
    return prompt


# ================= ROUTE =================
@app.route("/generate", methods=["POST"])
def generate():
    data = request.json or {}

    session_id = str(data.get("sessionId", "default"))
    message = data.get("message", "").strip()

    if not message:
        return jsonify({"answer": "Silakan ketik pesan 😊", "confidence": 0})

    now = time.time()
    last = last_request.get(session_id, 0)
    if now - last < REQUEST_COOLDOWN:
        return jsonify({
            "answer": "Tunggu sebentar sebelum mengirim pesan lagi ⏳",
            "confidence": 0
        })

    last_request[session_id] = now

    if session_id not in sessions:
        sessions[session_id] = []

    prompt = build_prompt(session_id, message)

    try:
        response = model.generate_content(prompt)
        answer = response.text.strip()
        confidence = 0.95

    except Exception as e:
        print("❌ Gemini Error:", e)
        answer = (
            "AI sedang sibuk atau kuota sementara habis. "
            "Silakan coba lagi beberapa saat."
        )
        confidence = 0

    sessions[session_id].append({
        "user": message,
        "bot": answer
    })

    return jsonify({
        "answer": answer,
        "confidence": confidence
    })


# ================= RUN =================
if __name__ == "__main__":
    print("🤖 Gemini Ultra Smart Server running on http://localhost:8000")
    app.run(host="0.0.0.0", port=8000)
