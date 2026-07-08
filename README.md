# 🏥 HealthGuard AI — IBM Watsonx Symptom Checker

> **AI-powered health symptom analysis, nutrition planning, and family health guidance — built with Python Flask and IBM Watsonx.ai Granite models.**

![IBM Watsonx](https://img.shields.io/badge/IBM%20Watsonx-AI-blue?style=flat-square&logo=ibm)
![Python](https://img.shields.io/badge/Python-3.10%2B-green?style=flat-square&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.0-black?style=flat-square&logo=flask)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-purple?style=flat-square&logo=bootstrap)

---

## 📋 Table of Contents

1. [Features](#-features)
2. [Project Structure](#-project-structure)
3. [Prerequisites](#-prerequisites)
4. [IBM Cloud Setup](#-ibm-cloud-setup)
5. [Local Installation](#-local-installation)
6. [Configuration (.env)](#-configuration-env)
7. [Agent Customisation](#-agent-customisation)
8. [Running the App](#-running-the-app)
9. [Deployment](#-deployment)
10. [API Reference](#-api-reference)
11. [Security Notes](#-security-notes)
12. [Disclaimer](#-medical-disclaimer)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤒 **Symptom Analysis** | Natural language symptom input with probable conditions, urgency levels |
| 🚦 **Urgency Triage** | EMERGENCY / URGENT / MODERATE / MILD colour-coded assessment |
| 🥗 **Nutrition Planning** | Personalised meal plans for diabetes, heart health, immunity, general wellness |
| 👨‍👩‍👧 **Family Health** | Age-specific guidance (infant to elderly) |
| 🌍 **Multi-language** | Detects and responds in the user's language (50+ languages) |
| 💊 **Home Remedies** | Evidence-based self-care advice |
| 🏥 **Doctor Referral** | Clear "when to see a doctor" guidance |
| 🌙 **Dark Mode** | Full dark / light theme toggle with localStorage persistence |
| 🎙️ **Voice Input** | Web Speech API voice-to-text support |
| 💾 **Chat Export** | Download full conversation as a text file |
| ⚡ **Quick Cards** | One-tap symptom card shortcuts |
| 📱 **Responsive** | Mobile-first Bootstrap 5 design |

---

## 📁 Project Structure

```
health-symptom-checker/
├── app.py                  # Flask backend + Watsonx AI integration
├── requirements.txt        # Python dependencies
├── .env                    # 🔒 Secret credentials (never commit!)
├── .env.example            # Credentials template
├── templates/
│   └── index.html          # Main HTML dashboard
└── static/
    ├── css/
    │   └── style.css       # Full custom design system
    └── js/
        └── app.js          # Frontend logic (chat, themes, voice)
```

---

## 🔧 Prerequisites

- Python **3.10+**
- pip (Python package manager)
- An **IBM Cloud** account (free tier available)
- An **IBM Watsonx.ai** project

---

## ☁️ IBM Cloud Setup

### Step 1 — Create an IBM Cloud Account

1. Go to [https://cloud.ibm.com/registration](https://cloud.ibm.com/registration)
2. Sign up for a free account

### Step 2 — Create a Watsonx.ai Project

1. Navigate to **[IBM Watsonx.ai](https://dataplatform.cloud.ibm.com/wx/home)**
2. Click **"New project"** → **"Create an empty project"**
3. Give it a name (e.g., `HealthGuard AI`)
4. Click **"Create"**
5. Copy the **Project ID** from the project Settings page

### Step 3 — Generate an IBM Cloud API Key

1. Go to **[IBM Cloud IAM API Keys](https://cloud.ibm.com/iam/apikeys)**
2. Click **"Create an IBM Cloud API key"**
3. Give it a name (e.g., `healthguard-key`)
4. Click **"Create"** and **copy the key immediately** (shown only once!)

### Step 4 — Associate Watson Machine Learning Service

1. In your Watsonx project, go to **Manage → Services & Integrations**
2. Click **"Associate service"**
3. Add **"Watson Machine Learning"** (lite/free tier available)

---

## 💻 Local Installation

```bash
# 1. Clone or download this project
cd health-symptom-checker

# 2. Create a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt
```

---

## 🔑 Configuration (.env)

Create a `.env` file in the project root (copy from `.env.example`):

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Edit `.env` and fill in your credentials:

```env
IBM_API_KEY=your_actual_ibm_cloud_api_key
IBM_PROJECT_ID=your_actual_watsonx_project_id
IBM_WATSONX_URL=https://us-south.ml.cloud.ibm.com

FLASK_SECRET_KEY=a-long-random-string-change-this
FLASK_ENV=development
FLASK_DEBUG=True
PORT=5000
```

> ⚠️ **IMPORTANT:** The `.env` file is listed in `.gitignore` and will NOT be committed to version control. Never share your API key publicly.

### Region URLs

| Region | URL |
|---|---|
| US South (Dallas) | `https://us-south.ml.cloud.ibm.com` |
| EU (Frankfurt) | `https://eu-de.ml.cloud.ibm.com` |
| UK (London) | `https://eu-gb.ml.cloud.ibm.com` |
| JP (Tokyo) | `https://jp-tok.ml.cloud.ibm.com` |
| Sydney | `https://au-syd.ml.cloud.ibm.com` |

---

## 🤖 Agent Customisation

The `AGENT_INSTRUCTIONS` block inside [`app.py`](app.py) is your **central control panel** for the AI agent. No other code changes are needed:

```python
AGENT_INSTRUCTIONS = """
You are HealthGuard AI ...
# Edit tone, specialisation, safety rules here
"""
```

### What you can customise:

| Section | What to edit |
|---|---|
| `CORE IDENTITY & TONE` | Agent name, language style, personality |
| `SYMPTOM ANALYSIS CAPABILITIES` | Output structure, sections to include/exclude |
| `NUTRITION & MEAL PLANNING` | Dietary preferences, allergy handling |
| `FAMILY HEALTH RECOMMENDATIONS` | Age groups, paediatric guidelines |
| `HEALTH ANALYSIS & REPORTS` | Report depth, screening recommendations |
| `SAFETY RULES` | Emergency escalation, disclaimer wording |
| `RESPONSE FORMAT` | Section headers, bullet depth, sign-off message |

### Switching the Granite Model

Change the model ID in `get_watsonx_model()`:

```python
model_id="ibm/granite-3-8b-instruct"     # Default — best balance
model_id="ibm/granite-3-2b-instruct"     # Faster, lighter
model_id="ibm/granite-13b-instruct-v2"   # Larger, more detailed
```

---

## ▶️ Running the App

```bash
# Make sure venv is activated
python app.py
```

Output:
```
════════════════════════════════════════════════════════════
  🏥  HealthGuard AI — IBM Watsonx.ai Symptom Checker
  🌐  Running on: http://localhost:5000
  🤖  Model: ibm/granite-3-8b-instruct
  🔑  API Key: ✅ Loaded
════════════════════════════════════════════════════════════
```

Open your browser at **[http://localhost:5000](http://localhost:5000)**

---

## 🚀 Deployment

### Option A — Gunicorn (Linux/macOS Production)

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Option B — IBM Code Engine

```bash
# 1. Install IBM Cloud CLI
# https://cloud.ibm.com/docs/cli

# 2. Login
ibmcloud login --apikey $IBM_API_KEY -r us-south

# 3. Target Code Engine project
ibmcloud ce project create --name healthguard
ibmcloud ce project select --name healthguard

# 4. Create a secret from your .env
ibmcloud ce secret create --name healthguard-secrets \
  --from-env-file .env

# 5. Deploy the app
ibmcloud ce app create --name healthguard-ai \
  --image ibmcom/python:3.11 \
  --env-from-secret healthguard-secrets \
  --port 5000
```

### Option C — Docker

```dockerfile
# Dockerfile (create in project root)
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["gunicorn", "-w", "2", "-b", "0.0.0.0:5000", "app:app"]
```

```bash
docker build -t healthguard-ai .
docker run -p 5000:5000 --env-file .env healthguard-ai
```

### Option D — Render.com (Free tier)

1. Push code to GitHub (ensure `.env` is in `.gitignore`)
2. Create a new **Web Service** on [render.com](https://render.com)
3. Set environment variables in the Render dashboard
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app`

### Option E — Railway.app

1. Connect GitHub repo
2. Add environment variables from `.env`
3. Railway auto-detects Python/Flask and deploys

---

## 📡 API Reference

### `POST /api/chat`

Send a chat message and receive an AI health response.

**Request:**
```json
{
  "message": "I have a sore throat and fever since yesterday"
}
```

**Response:**
```json
{
  "response": "## 🔍 Possible Conditions\n...",
  "timestamp": "14:32",
  "history_count": 2
}
```

---

### `POST /api/clear`

Clear the current session's chat history.

**Response:** `{ "status": "cleared" }`

---

### `GET /api/health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "service": "HealthGuard AI",
  "model": "ibm/granite-3-8b-instruct",
  "timestamp": "2025-07-08T12:00:00Z"
}
```

---

### `GET /api/quick-symptoms`

Returns the list of quick symptom cards.

---

## 🔒 Security Notes

- **Never commit `.env`** — it is gitignored by default
- Use **environment variables** for all credentials in production
- The Flask session is cookie-based; set a strong `FLASK_SECRET_KEY`
- CORS is enabled via `flask-cors` — restrict origins in production:
  ```python
  CORS(app, origins=["https://yourdomain.com"])
  ```
- Rate-limit the `/api/chat` endpoint in production using `flask-limiter`

---

## ⚕️ Medical Disclaimer

> **HealthGuard AI provides educational health information only.**
> It is NOT a substitute for professional medical advice, diagnosis, or treatment.
> Always consult a qualified and licensed healthcare provider for any medical concerns.
> In case of emergency, call your local emergency services immediately (911, 999, 108, 112).

---

## 📦 Dependencies

| Package | Version | Purpose |
|---|---|---|
| flask | 3.0.3 | Web framework |
| flask-cors | 4.0.1 | Cross-Origin Resource Sharing |
| python-dotenv | 1.0.1 | Load `.env` credentials |
| ibm-watsonx-ai | 1.1.2 | IBM Watsonx Granite model client |
| requests | 2.32.3 | HTTP client |
| gunicorn | 22.0.0 | Production WSGI server |

---

## 🤝 Built With

- **[IBM Watsonx.ai](https://www.ibm.com/watsonx)** — Granite Foundation Models
- **[Flask](https://flask.palletsprojects.com/)** — Python Web Framework
- **[Bootstrap 5](https://getbootstrap.com/)** — Responsive UI
- **[Bootstrap Icons](https://icons.getbootstrap.com/)** — Icon library
- **[Marked.js](https://marked.js.org/)** — Markdown rendering

---

*Made with ❤️ using IBM Watsonx.ai · HealthGuard AI © 2025*
