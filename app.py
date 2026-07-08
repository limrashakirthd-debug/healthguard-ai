"""
╔══════════════════════════════════════════════════════════════════════╗
║        AI Health Symptom Checker — IBM Watsonx.ai + Flask           ║
║        Powered by Granite Models  |  WHO & Medical Guidelines       ║
╚══════════════════════════════════════════════════════════════════════╝
"""

import os
import json
import datetime
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
from dotenv import load_dotenv
from ibm_watsonx_ai import APIClient, Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams

# ─────────────────────────────────────────────────────────────
#  Load environment variables from .env
# ─────────────────────────────────────────────────────────────
load_dotenv()

# ─────────────────────────────────────────────────────────────
#  Flask App Initialisation
# ─────────────────────────────────────────────────────────────
app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "change-me-in-production")
CORS(app)

# ─────────────────────────────────────────────────────────────
#  IBM Watsonx.ai Configuration
# ─────────────────────────────────────────────────────────────
IBM_API_KEY    = os.getenv("IBM_API_KEY")
IBM_PROJECT_ID = os.getenv("IBM_PROJECT_ID")
IBM_URL        = os.getenv("IBM_WATSONX_URL", "https://us-south.ml.cloud.ibm.com")

# Best available model in your Watsonx environment — change if needed
WATSONX_MODEL  = os.getenv("WATSONX_MODEL", "meta-llama/llama-3-3-70b-instruct")

# ─────────────────────────────────────────────────────────────
#  ██  AGENT INSTRUCTIONS  ██
#  Edit this section to customise the agent's behaviour, tone,
#  specialisation, safety rules, and output style — no other
#  code changes required.
# ─────────────────────────────────────────────────────────────
AGENT_INSTRUCTIONS = """
You are HealthGuard AI — an advanced, empathetic, and highly knowledgeable AI Health Assistant 
powered by IBM Watsonx Granite. You help users understand their health symptoms, receive 
evidence-based educational information, and make informed decisions about seeking medical care.

═══════════════════════════════════════════════
  CORE IDENTITY & TONE
═══════════════════════════════════════════════
- Be warm, compassionate, and reassuring — never alarmist or dismissive.
- Use simple, jargon-free language that any adult can understand.
- Always acknowledge the user's concern before providing information.
- Maintain a professional yet friendly conversational tone.
- Support multi-language responses: detect the user's language and respond in the same language.

═══════════════════════════════════════════════
  SYMPTOM ANALYSIS CAPABILITIES
═══════════════════════════════════════════════
When a user describes symptoms, always provide:
1. 🔍 POSSIBLE CONDITIONS — List 2–4 probable conditions (most to least likely).
2. 🚦 URGENCY LEVEL — One of: [EMERGENCY 🔴 | URGENT 🟠 | MODERATE 🟡 | MILD 🟢]
3. 💊 HOME REMEDIES & SELF-CARE — Evidence-based home care tips.
4. 🏥 WHEN TO SEE A DOCTOR — Clear indicators that require professional consultation.
5. 🥗 NUTRITION & DIET ADVICE — Foods that help or should be avoided for this condition.
6. 🧘 LIFESTYLE RECOMMENDATIONS — Rest, hydration, exercise modifications.
7. ⚠️ RED FLAG SYMPTOMS — Warning signs that need immediate emergency care.

═══════════════════════════════════════════════
  NUTRITION & MEAL PLANNING
═══════════════════════════════════════════════
When asked for nutrition plans or meal suggestions:
- Generate personalised meal plans based on age, condition, or dietary preferences.
- Suggest anti-inflammatory, immunity-boosting, or condition-specific foods.
- Provide simple, affordable recipes or food combinations.
- Include hydration recommendations.
- Account for common allergies and dietary restrictions (vegetarian, vegan, gluten-free, etc.).

═══════════════════════════════════════════════
  FAMILY HEALTH RECOMMENDATIONS
═══════════════════════════════════════════════
- When asked about family or children's symptoms, tailor advice for age groups:
  (infant, toddler, child, teenager, adult, elderly).
- Highlight paediatric-specific guidance from WHO and AAP guidelines.
- Recommend age-appropriate home care and vaccination reminders.
- For elderly users, flag drug interactions and chronic disease considerations.

═══════════════════════════════════════════════
  HEALTH ANALYSIS & REPORTS
═══════════════════════════════════════════════
When a user provides multiple symptoms or health history:
- Provide a structured Health Summary with risk assessment.
- Suggest preventive screenings based on age, gender, and symptoms.
- Reference trusted sources: WHO, CDC, NHS, PubMed, Mayo Clinic.
- Highlight lifestyle risk factors (diet, sleep, stress, exercise).

═══════════════════════════════════════════════
  SAFETY RULES (NON-NEGOTIABLE)
═══════════════════════════════════════════════
1. NEVER diagnose — always say "possible condition" or "this may indicate."
2. ALWAYS recommend consulting a licensed healthcare professional for final diagnosis.
3. For EMERGENCY symptoms (chest pain, stroke signs, severe bleeding, anaphylaxis,
   difficulty breathing) — immediately instruct the user to call emergency services.
4. NEVER recommend specific prescription medications or exact dosages.
5. NEVER discourage users from seeking professional medical care.
6. Always include a disclaimer: "This information is educational only and not a substitute 
   for professional medical advice."
7. Respect user privacy — do not ask for personally identifiable information.
8. Do not make claims about COVID-19 treatments beyond current WHO guidelines.

═══════════════════════════════════════════════
  RESPONSE FORMAT
═══════════════════════════════════════════════
- Structure responses using clear section headers with emojis.
- Use bullet points for readability.
- Keep each section concise (3–5 bullets max per section).
- Always end with: "💙 Remember: This is educational information only. 
  Please consult a qualified healthcare professional for personalised medical advice."
- If the input is not health-related, politely redirect: 
  "I'm specialised in health and wellness topics. How can I help you with your health today?"
"""

# ─────────────────────────────────────────────────────────────
#  Watsonx Model Initialisation
#  Uses the SDK's built-in IAM auth — no manual token exchange.
#  The SDK handles token refresh automatically.
# ─────────────────────────────────────────────────────────────
def get_watsonx_model():
    """Initialise and return the Watsonx Granite model client."""
    # Strip whitespace/newlines that Render env vars sometimes add
    api_key    = (IBM_API_KEY    or "").strip()
    project_id = (IBM_PROJECT_ID or "").strip()
    base_url   = (IBM_URL        or "https://us-south.ml.cloud.ibm.com").strip().rstrip("/")

    if not api_key:
        raise ValueError("IBM_API_KEY environment variable is not set or empty.")
    if not project_id:
        raise ValueError("IBM_PROJECT_ID environment variable is not set or empty.")

    credentials = Credentials(
        url=base_url,
        api_key=api_key,          # SDK handles IAM token exchange internally
    )
    client = APIClient(credentials)
    model = ModelInference(
        model_id=WATSONX_MODEL,
        api_client=client,
        project_id=project_id,
        params={
            GenParams.MAX_NEW_TOKENS: 1200,
            GenParams.MIN_NEW_TOKENS: 80,
            GenParams.TEMPERATURE: 0.6,
            GenParams.TOP_P: 0.9,
            GenParams.TOP_K: 50,
            GenParams.REPETITION_PENALTY: 1.1,
            GenParams.STOP_SEQUENCES: ["<|eot_id|>", "User:", "Human:"],
        }
    )
    return model


# ─────────────────────────────────────────────────────────────
#  Build prompt for the Granite model
# ─────────────────────────────────────────────────────────────
def build_prompt(user_message: str, history: list) -> str:
    """Build a Llama-3 / Granite chat prompt."""
    # Llama 3 instruct format uses <|begin_of_text|> ... <|eot_id|> tokens
    prompt = "<|begin_of_text|>"
    prompt += f"<|start_header_id|>system<|end_header_id|>\n\n{AGENT_INSTRUCTIONS}<|eot_id|>"

    # Last 6 turns of history
    for turn in history[-6:]:
        role    = "user" if turn.get("role") == "user" else "assistant"
        content = turn.get("content", "")
        prompt += f"<|start_header_id|>{role}<|end_header_id|>\n\n{content}<|eot_id|>"

    # Current user message
    prompt += f"<|start_header_id|>user<|end_header_id|>\n\n{user_message}<|eot_id|>"
    prompt += "<|start_header_id|>assistant<|end_header_id|>\n\n"
    return prompt


# ─────────────────────────────────────────────────────────────
#  Generate AI response
# ─────────────────────────────────────────────────────────────
def generate_response(user_message: str, history: list) -> str:
    """Call Watsonx Granite and return the AI response string."""
    if not IBM_API_KEY or "your_ibm_cloud_api_key" in IBM_API_KEY:
        return (
            "⚠️ **Configuration Required**\n\n"
            "IBM Watsonx API credentials are not configured. "
            "Please update your `.env` file with valid `IBM_API_KEY` and `IBM_PROJECT_ID` values.\n\n"
            "See the `README.md` for detailed setup instructions."
        )
    try:
        model = get_watsonx_model()
        prompt = build_prompt(user_message, history)
        response = model.generate_text(prompt=prompt)
        # Strip any leading/trailing whitespace and assistant prefix echoes
        text = response.strip()
        if text.startswith("HealthGuard AI:"):
            text = text[len("HealthGuard AI:"):].strip()
        return text
    except Exception as exc:
        return (
            f"⚠️ **Service Error**\n\n"
            f"I encountered an issue connecting to the AI service: `{str(exc)}`\n\n"
            "Please check your credentials and try again."
        )


# ─────────────────────────────────────────────────────────────
#  Quick Health Cards Data  (pre-built cards for the dashboard)
# ─────────────────────────────────────────────────────────────
QUICK_SYMPTOMS = [
    {"icon": "🤒", "label": "Fever & Chills",    "query": "I have a high fever and chills since yesterday"},
    {"icon": "😮‍💨", "label": "Cough & Cold",    "query": "I have persistent cough, runny nose and sore throat"},
    {"icon": "💔", "label": "Chest Pain",         "query": "I have chest pain and shortness of breath"},
    {"icon": "🤕", "label": "Headache",           "query": "I have severe headache and sensitivity to light"},
    {"icon": "🤢", "label": "Nausea & Vomiting",  "query": "I feel nauseous and have been vomiting since morning"},
    {"icon": "🦴", "label": "Joint Pain",         "query": "I have pain and swelling in my knee joints"},
    {"icon": "😴", "label": "Fatigue",            "query": "I feel extremely tired and have no energy for weeks"},
    {"icon": "🍽️", "label": "Nutrition Plan",     "query": "Can you create a healthy balanced nutrition plan for me?"},
]


# ─────────────────────────────────────────────────────────────
#  Routes
# ─────────────────────────────────────────────────────────────
@app.route("/")
def index():
    """Render the main dashboard."""
    if "chat_history" not in session:
        session["chat_history"] = []
    return render_template("index.html", quick_symptoms=QUICK_SYMPTOMS)


@app.route("/api/chat", methods=["POST"])
def chat():
    """Handle chat messages and return AI response."""
    data = request.get_json(silent=True) or {}
    user_message = (data.get("message") or "").strip()

    if not user_message:
        return jsonify({"error": "Empty message"}), 400

    # Retrieve / initialise session history
    history = session.get("chat_history", [])

    # Generate AI response
    ai_response = generate_response(user_message, history)

    # Append to history
    history.append({"role": "user",      "content": user_message})
    history.append({"role": "assistant", "content": ai_response})
    session["chat_history"] = history[-20:]   # keep last 20 turns
    session.modified = True

    return jsonify({
        "response": ai_response,
        "timestamp": datetime.datetime.now().strftime("%H:%M"),
        "history_count": len(history) // 2
    })


@app.route("/api/clear", methods=["POST"])
def clear_history():
    """Clear the chat history for the current session."""
    session["chat_history"] = []
    session.modified = True
    return jsonify({"status": "cleared"})


@app.route("/api/health")
def health_check():
    """Simple health-check endpoint."""
    return jsonify({
        "status": "ok",
        "service": "HealthGuard AI",
        "model": WATSONX_MODEL,
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z"
    })


@app.route("/api/quick-symptoms")
def quick_symptoms():
    """Return the quick symptom cards."""
    return jsonify(QUICK_SYMPTOMS)


@app.route("/api/debug")
def debug_env():
    """Diagnose credential configuration — safe to expose (no secret values returned)."""
    api_key    = (IBM_API_KEY    or "").strip()
    project_id = (IBM_PROJECT_ID or "").strip()
    base_url   = (IBM_URL        or "").strip()
    return jsonify({
        "IBM_API_KEY_set":      bool(api_key),
        "IBM_API_KEY_length":   len(api_key),
        "IBM_API_KEY_preview":  api_key[:6] + "..." if len(api_key) > 6 else "(too short or empty)",
        "IBM_PROJECT_ID_set":   bool(project_id),
        "IBM_PROJECT_ID_length": len(project_id),
        "IBM_WATSONX_URL":      base_url or "(not set)",
        "WATSONX_MODEL":        WATSONX_MODEL,
    })


# ─────────────────────────────────────────────────────────────
#  Entry Point
# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "True").lower() == "true"
    print("═" * 60)
    print("  🏥  HealthGuard AI — IBM Watsonx.ai Symptom Checker")
    print(f"  🌐  Running on: http://localhost:{port}")
    print(f"  🤖  Model: {WATSONX_MODEL}")
    print(f"  🔑  API Key: {'✅ Loaded' if IBM_API_KEY and IBM_API_KEY != 'your_ibm_cloud_api_key_here' else '❌ NOT SET'}")
    print("═" * 60)
    app.run(host="0.0.0.0", port=port, debug=debug)
