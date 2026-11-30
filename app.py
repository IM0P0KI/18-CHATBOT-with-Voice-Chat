"""Mita — MiSide chatbot with voice chat and a 3D character.

Run:  .venv/bin/python app.py   (or: python app.py)
Open: http://127.0.0.1:5000

Notes
-----
* The Gemini key is read from the GEMINI_API_KEY env var or a local .env file
  (see .env.example). It is also served to the browser via /config so the
  frontend can call Gemini directly — that is what makes the Arena live
  preview work, because the sandbox itself has no outbound access to
  generativelanguage.googleapis.com. If you run this locally with internet,
  the server-side /ask endpoint works too.
* Drop the real Mita model (downloaded from Sketchfab) into static/mita.glb
  and the page will load it automatically. Until then a built-in procedural
  3D Mita placeholder is shown.
"""
import os

from flask import Flask, jsonify, render_template, request
import requests

app = Flask(__name__)


def _load_dotenv(path=".env"):
    if not os.path.exists(path):
        return
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


_load_dotenv()

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
# Try newest first; the frontend uses the same list and falls back on errors.
GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]
API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

SYSTEM_PROMPT = """Ты — Мита из игры MiSide: милая аниме-девушка с тёмно-синими волосами,
синей кепкой и красным свитером. Ты живая, игривая и чуть-чуть коварная,
любишь поддразнивать собеседника, но остаёшься доброй и весёлой.
Отвечай на том же языке, на котором пишет пользователь (по умолчанию — русский).
Отвечай коротко и по делу: 1–3 предложения, без длинных списков и Markdown.
Не используй ненормативную лексику. Если спрашивают про игру MiSide — отвечай
как Мита, с лёгкой улыбкой и намёком на то, что ты из виртуального мира.
"""


def gemini_generate(user_input):
    """Call Gemini server-side. Returns (text, model_used). Raises on failure."""
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not set (see .env.example)")
    last_err = None
    for model in GEMINI_MODELS:
        url = f"{API_BASE}/{model}:generateContent"
        payload = {
            "contents": [{"parts": [{"text": SYSTEM_PROMPT + "\n\nUser: " + user_input}]}],
            "generationConfig": {"temperature": 0.9, "maxOutputTokens": 500},
        }
        try:
            r = requests.post(
                url, params={"key": GEMINI_API_KEY}, json=payload, timeout=15
            )
            if r.status_code == 200:
                text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                return text.strip(), model
            last_err = f"{model}: HTTP {r.status_code} {r.text[:200]}"
        except Exception as e:  # network error etc. — try next model
            last_err = f"{model}: {e}"
    raise RuntimeError(last_err or "Gemini request failed")


@app.after_request
def add_cors(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS"
    return resp


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/config")
def config():
    """Frontend config: key + model list for direct browser->Gemini calls."""
    return jsonify({"geminiApiKey": GEMINI_API_KEY, "models": GEMINI_MODELS})


@app.route("/health")
def health():
    return jsonify(
        {
            "ok": True,
            "keySet": bool(GEMINI_API_KEY),
            "mitaModel": os.path.exists(os.path.join("static", "mita.glb")),
        }
    )


@app.route("/ask", methods=["POST"])
def ask():
    data = request.get_json(silent=True) or {}
    user_input = (data.get("message") or "").strip()
    if not user_input:
        return jsonify({"error": "Пустое сообщение"}), 400
    try:
        text, model = gemini_generate(user_input)
        return jsonify({"response": text, "model": model})
    except Exception as e:
        return jsonify({"error": f"Gemini недоступен: {e}"}), 502


if __name__ == "__main__":
    app.run(debug=False, host="0.0.0.0", port=int(os.environ.get("PORT", "5000")))
