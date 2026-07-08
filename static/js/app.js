/* ══════════════════════════════════════════════════════════════
   HealthGuard AI — Frontend Application Logic
   IBM Watsonx · Granite · Flask
   ══════════════════════════════════════════════════════════════ */

"use strict";

// ─────────────────────────────────────────────────
//  State
// ─────────────────────────────────────────────────
let isLoading         = false;
let voiceActive       = false;
let recognition       = null;
let currentTipIndex   = 0;
let selectedSeverity  = "";   // "Mild" | "Moderate" | "Severe"
let contextBarOpen    = false;

// ─────────────────────────────────────────────────
//  Health Tips Data
// ─────────────────────────────────────────────────
const HEALTH_TIPS = [
  {
    text: '"Drink at least 8 glasses of water daily to support kidney function and maintain energy levels."',
    source: "— WHO Hydration Guidelines"
  },
  {
    text: '"Aim for at least 30 minutes of moderate physical activity, 5 days a week, to reduce the risk of chronic diseases."',
    source: "— WHO Physical Activity Guidelines"
  },
  {
    text: '"A balanced diet rich in fruits, vegetables, whole grains, and lean proteins supports immune function and overall health."',
    source: "— NHS Eatwell Guide"
  },
  {
    text: '"Adults should aim for 7–9 hours of quality sleep per night to support brain function and immune health."',
    source: "— CDC Sleep & Health"
  },
  {
    text: '"Regular handwashing with soap for at least 20 seconds is one of the most effective ways to prevent infections."',
    source: "— CDC Hygiene Guidelines"
  },
  {
    text: '"Stress management through mindfulness, breathing exercises, or yoga can significantly reduce the risk of heart disease."',
    source: "— Mayo Clinic Mental Health"
  }
];

// ─────────────────────────────────────────────────
//  DOM Ready
// ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  renderWelcomeMessage();
  initTextareaAutoResize();
  loadTip(0);
  setupEnterKeyHandler();
  initContextBarListeners();

  // Toast container
  const toastContainer = document.createElement("div");
  toastContainer.className = "hg-toast-container";
  toastContainer.id = "toastContainer";
  document.body.appendChild(toastContainer);
});

// ─────────────────────────────────────────────────
//  Theme (Dark / Light)
// ─────────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem("hg_theme") || "light";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("hg_theme", theme);
  const icon = document.getElementById("themeIcon");
  if (!icon) return;
  icon.className = theme === "dark" ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(current === "dark" ? "light" : "dark");
}

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("themeToggle");
  if (btn) btn.addEventListener("click", toggleTheme);
});

// ─────────────────────────────────────────────────
//  Welcome Message
// ─────────────────────────────────────────────────
function renderWelcomeMessage() {
  const container = document.getElementById("chatMessages");
  if (!container) return;

  const welcome = document.createElement("div");
  welcome.className = "welcome-card";
  welcome.innerHTML = `
    <div class="wc-title">👋 Welcome to HealthGuard AI</div>
    <p>
      I'm your AI-powered health assistant, backed by IBM Watsonx Granite.<br>
      For the most accurate analysis, fill in your <strong>Patient Details</strong>
      (age, gender, severity, duration) above the message box — then describe your symptoms.<br><br>
      <strong>Type below or tap a Quick Symptom card to get started.</strong>
    </p>
  `;
  container.appendChild(welcome);

  // First AI greeting bubble
  appendMessage(
    "ai",
    "Hello! 👋 I'm **HealthGuard AI**, your personal health assistant.\n\n" +
    "For a **more precise analysis**, please fill in the **Patient Details panel** above the chat box:\n" +
    "- 🎂 **Age** — helps tailor advice for your life stage\n" +
    "- 🧬 **Gender** — relevant for certain conditions\n" +
    "- 🟡 **Severity** — Mild / Moderate / Severe\n" +
    "- ⏱️ **Duration** — how long you've had symptoms\n\n" +
    "Then describe your symptoms below. You can also:\n" +
    "- 🥗 Ask for a personalised nutrition plan\n" +
    "- 👨‍👩‍👧 Get family & child health guidance\n" +
    "- 🌍 Chat in your preferred language\n\n" +
    "**What symptoms can I help you with today?**\n\n" +
    "💙 *This is educational information only. Always consult a qualified healthcare professional.*",
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
}

// ─────────────────────────────────────────────────
//  Append message bubble
// ─────────────────────────────────────────────────
function appendMessage(role, content, time) {
  const container = document.getElementById("chatMessages");
  if (!container) return;

  const isUser = role === "user";
  const div    = document.createElement("div");
  div.className = `msg ${isUser ? "user" : "ai"}`;

  const avatarIcon = isUser ? "bi-person-fill" : "bi-robot";
  const timeStr    = time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Render markdown for AI messages
  let renderedContent = content;
  if (!isUser && typeof marked !== "undefined") {
    try {
      marked.setOptions({ breaks: true, gfm: true });
      renderedContent = marked.parse(content);
    } catch (e) {
      renderedContent = content.replace(/\n/g, "<br>");
    }
  } else if (!isUser) {
    renderedContent = content.replace(/\n/g, "<br>");
  }

  div.innerHTML = `
    <div class="msg-avatar"><i class="bi ${avatarIcon}"></i></div>
    <div class="msg-content">
      <div class="msg-bubble">${isUser ? escapeHTML(content) : renderedContent}</div>
      <div class="msg-time">${timeStr}</div>
    </div>
  `;

  container.appendChild(div);
  scrollToBottom(container);
}

function escapeHTML(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

function scrollToBottom(el) {
  el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
}

// ─────────────────────────────────────────────────
//  Send Message
// ─────────────────────────────────────────────────
// ─────────────────────────────────────────────────
//  Patient Context Bar
// ─────────────────────────────────────────────────
function toggleContextBar() {
  contextBarOpen = !contextBarOpen;
  const body    = document.getElementById("pcbBody");
  const chevron = document.getElementById("pcbChevron");
  if (body)    body.classList.toggle("pcb-open", contextBarOpen);
  if (chevron) chevron.classList.toggle("pcb-chevron-up", contextBarOpen);
}

function setSeverity(btn) {
  selectedSeverity = btn.dataset.val;
  document.querySelectorAll(".sev-btn").forEach(b => b.classList.remove("sev-active"));
  btn.classList.add("sev-active");
  updateContextSummary();
}

function getPatientContext() {
  const age     = (document.getElementById("pcbAge")?.value    || "").trim();
  const gender  = (document.getElementById("pcbGender")?.value || "").trim();
  const durNum  = (document.getElementById("pcbDurNum")?.value  || "").trim();
  const durUnit = (document.getElementById("pcbDurUnit")?.value || "days").trim();
  return { age, gender, severity: selectedSeverity, durNum, durUnit };
}

function buildContextPrefix(ctx) {
  const parts = [];
  if (ctx.age)      parts.push(`Age: ${ctx.age}`);
  if (ctx.gender)   parts.push(`Gender: ${ctx.gender}`);
  if (ctx.severity) parts.push(`Severity: ${ctx.severity}`);
  if (ctx.durNum)   parts.push(`Duration: ${ctx.durNum} ${ctx.durUnit}`);
  if (!parts.length) return "";
  return `[Patient context — ${parts.join(" | ")}]\n\n`;
}

function updateContextSummary() {
  const ctx    = getPatientContext();
  const el     = document.getElementById("pcbSummary");
  const badge  = document.getElementById("pcbBadge");
  const parts  = [];
  if (ctx.age)      parts.push(`${ctx.age} yrs`);
  if (ctx.gender)   parts.push(ctx.gender);
  if (ctx.severity) parts.push(ctx.severity);
  if (ctx.durNum)   parts.push(`${ctx.durNum} ${ctx.durUnit}`);

  if (el) {
    el.innerHTML = parts.length
      ? parts.map(p => `<span class="pcb-pill">${p}</span>`).join("")
      : "";
  }
  if (badge) {
    badge.textContent = parts.length
      ? `✅ ${parts.length} detail${parts.length > 1 ? "s" : ""} set`
      : "optional — adds precision";
    badge.className = parts.length ? "pcb-badge pcb-badge-filled" : "pcb-badge";
  }
}

function initContextBarListeners() {
  ["pcbAge", "pcbGender", "pcbDurNum", "pcbDurUnit"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", updateContextSummary);
    if (el) el.addEventListener("change", updateContextSummary);
  });
  // Auto-open the bar on first focus of textarea
  const ta = document.getElementById("messageInput");
  if (ta) {
    ta.addEventListener("focus", () => {
      if (!contextBarOpen) toggleContextBar();
    }, { once: true });
  }
}

// ─────────────────────────────────────────────────
//  Send Message
// ─────────────────────────────────────────────────
async function sendMessage() {
  if (isLoading) return;

  const input   = document.getElementById("messageInput");
  const rawMsg  = (input?.value || "").trim();
  if (!rawMsg) {
    showToast("⚠️ Please type your symptoms or question first.", "warning");
    return;
  }

  // Build enriched message with patient context prefix
  const ctx     = getPatientContext();
  const prefix  = buildContextPrefix(ctx);
  const message = prefix + rawMsg;

  // Show user bubble with only what they typed (clean display)
  appendMessage("user", rawMsg);
  input.value = "";
  autoResizeTextarea(input);

  // Show typing indicator
  setLoading(true);

  try {
    const res = await fetch("/api/chat", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ message })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    setLoading(false);
    appendMessage("ai", data.response, data.timestamp);
  } catch (err) {
    setLoading(false);
    appendMessage(
      "ai",
      `⚠️ **Connection Error**\n\nI couldn't reach the AI service. Please check your connection and try again.\n\n*Error: ${err.message}*`,
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
    showToast("❌ Failed to get a response. Please try again.", "error");
  }
}

// ─────────────────────────────────────────────────
//  Loading / Typing indicator
// ─────────────────────────────────────────────────
function setLoading(state) {
  isLoading = state;
  const indicator = document.getElementById("typingIndicator");
  const sendBtn   = document.getElementById("sendBtn");

  if (indicator) indicator.classList.toggle("d-none", !state);
  if (sendBtn)   sendBtn.disabled = state;

  if (state) {
    const container = document.getElementById("chatMessages");
    if (container) scrollToBottom(container);
  }
}

// ─────────────────────────────────────────────────
//  Quick Symptom Cards
// ─────────────────────────────────────────────────
function sendQuickSymptom(query) {
  const input = document.getElementById("messageInput");
  if (input) {
    input.value = query;
    autoResizeTextarea(input);
  }
  // Scroll to chat and send
  document.getElementById("chat-section")?.scrollIntoView({ behavior: "smooth" });
  setTimeout(sendMessage, 400);
}

// ─────────────────────────────────────────────────
//  Nutrition Queries
// ─────────────────────────────────────────────────
const NUTRITION_QUERIES = {
  general:   "Please create a comprehensive balanced nutrition plan with healthy meal suggestions for an average adult for breakfast, lunch, dinner, and snacks.",
  diabetes:  "Please create a detailed diabetic-friendly nutrition plan with low-glycaemic meal options, foods to avoid, and tips to manage blood sugar naturally.",
  heart:     "Please create a heart-healthy nutrition plan rich in omega-3 fatty acids, low in sodium and saturated fats, to support cardiovascular health.",
  immunity:  "Please create an immunity-boosting nutrition plan with foods rich in Vitamin C, zinc, antioxidants, and probiotics to strengthen the immune system."
};

function sendNutritionQuery(type) {
  const query = NUTRITION_QUERIES[type] || NUTRITION_QUERIES.general;
  const input = document.getElementById("messageInput");
  if (input) {
    input.value = query;
    autoResizeTextarea(input);
  }
  document.getElementById("chat-section")?.scrollIntoView({ behavior: "smooth" });
  setTimeout(sendMessage, 400);
}

// ─────────────────────────────────────────────────
//  Suggestion chips
// ─────────────────────────────────────────────────
function fillSuggestion(el) {
  const input = document.getElementById("messageInput");
  if (input) {
    input.value = el.textContent;
    input.focus();
    autoResizeTextarea(input);
  }
}

// ─────────────────────────────────────────────────
//  Clear Chat
// ─────────────────────────────────────────────────
async function clearChat() {
  if (!confirm("Clear chat history? This cannot be undone.")) return;
  try {
    await fetch("/api/clear", { method: "POST" });
  } catch (_) { /* non-critical */ }

  const container = document.getElementById("chatMessages");
  if (container) container.innerHTML = "";
  renderWelcomeMessage();
  showToast("🗑️ Chat history cleared.", "info");
}

// ─────────────────────────────────────────────────
//  Export Chat
// ─────────────────────────────────────────────────
function exportChat() {
  const messages = document.querySelectorAll(".msg");
  if (!messages.length) {
    showToast("💬 No messages to export yet.", "info");
    return;
  }

  let text = "HealthGuard AI — Chat Export\n";
  text += "=" .repeat(50) + "\n";
  text += `Exported: ${new Date().toLocaleString()}\n`;
  text += "=" .repeat(50) + "\n\n";

  messages.forEach(msg => {
    const role    = msg.classList.contains("user") ? "You" : "HealthGuard AI";
    const bubble  = msg.querySelector(".msg-bubble");
    const time    = msg.querySelector(".msg-time");
    const content = bubble ? (bubble.innerText || bubble.textContent) : "";
    const ts      = time ? time.textContent : "";
    text += `[${ts}] ${role}:\n${content.trim()}\n\n`;
  });

  text += "\n" + "-".repeat(50) + "\n";
  text += "DISCLAIMER: This information is for educational purposes only.\n";
  text += "Always consult a qualified healthcare professional for medical advice.\n";

  const blob = new Blob([text], { type: "text/plain" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `healthguard-chat-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("💾 Chat exported successfully.", "success");
}

// ─────────────────────────────────────────────────
//  Voice Input (Web Speech API)
// ─────────────────────────────────────────────────
function toggleVoice() {
  if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
    showToast("🎙️ Voice input is not supported in this browser.", "warning");
    return;
  }

  if (voiceActive) {
    recognition?.stop();
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous    = false;
  recognition.interimResults = true;
  recognition.lang           = "en-US";

  const voiceBtn = document.getElementById("voiceBtn");
  const input    = document.getElementById("messageInput");

  recognition.onstart = () => {
    voiceActive = true;
    if (voiceBtn) voiceBtn.querySelector("i").className = "bi bi-mic-fill voice-active";
    showToast("🎙️ Listening... Speak your symptoms.", "info");
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map(r => r[0].transcript)
      .join("");
    if (input) {
      input.value = transcript;
      autoResizeTextarea(input);
    }
  };

  recognition.onend = () => {
    voiceActive = false;
    if (voiceBtn) voiceBtn.querySelector("i").className = "bi bi-mic";
  };

  recognition.onerror = (e) => {
    voiceActive = false;
    if (voiceBtn) voiceBtn.querySelector("i").className = "bi bi-mic";
    showToast("🎙️ Voice recognition error. Please try again.", "warning");
  };

  recognition.start();
}

// ─────────────────────────────────────────────────
//  Health Tips Carousel
// ─────────────────────────────────────────────────
function loadTip(index) {
  const carousel = document.getElementById("tipCarousel");
  const counter  = document.getElementById("tipCounter");
  if (!carousel) return;

  currentTipIndex = ((index % HEALTH_TIPS.length) + HEALTH_TIPS.length) % HEALTH_TIPS.length;
  const tip = HEALTH_TIPS[currentTipIndex];

  carousel.innerHTML = `
    <div class="tip-item active">
      <p>${tip.text}</p>
      <span class="tip-src">${tip.source}</span>
    </div>
  `;
  if (counter) counter.textContent = `${currentTipIndex + 1} / ${HEALTH_TIPS.length}`;
}

function nextTip() { loadTip(currentTipIndex + 1); }
function prevTip() { loadTip(currentTipIndex - 1); }

// Auto-rotate tips every 10 seconds
setInterval(() => { if (!document.hidden) nextTip(); }, 10000);

// ─────────────────────────────────────────────────
//  Toast Notifications
// ─────────────────────────────────────────────────
const TOAST_COLORS = {
  success: { icon: "bi-check-circle-fill", color: "#10b981" },
  error:   { icon: "bi-x-circle-fill",     color: "#ef4444" },
  warning: { icon: "bi-exclamation-triangle-fill", color: "#f59e0b" },
  info:    { icon: "bi-info-circle-fill",   color: "#3b82f6" }
};

function showToast(message, type = "info", duration = 3500) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const meta = TOAST_COLORS[type] || TOAST_COLORS.info;
  const toast = document.createElement("div");
  toast.className = "hg-toast";
  toast.innerHTML = `
    <i class="bi ${meta.icon}" style="color:${meta.color};font-size:1rem;flex-shrink:0"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

// ─────────────────────────────────────────────────
//  Textarea auto-resize
// ─────────────────────────────────────────────────
function autoResizeTextarea(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 120) + "px";
}

function initTextareaAutoResize() {
  const ta = document.getElementById("messageInput");
  if (!ta) return;
  ta.addEventListener("input", () => autoResizeTextarea(ta));
}

// ─────────────────────────────────────────────────
//  Enter key → send (Shift+Enter = newline)
// ─────────────────────────────────────────────────
function setupEnterKeyHandler() {
  const ta = document.getElementById("messageInput");
  if (!ta) return;
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
}

// ─────────────────────────────────────────────────
//  Navbar scroll effect
// ─────────────────────────────────────────────────
window.addEventListener("scroll", () => {
  const nav = document.getElementById("mainNav");
  if (!nav) return;
  nav.style.boxShadow = window.scrollY > 20
    ? "0 2px 20px rgba(0,0,0,.10)"
    : "none";
}, { passive: true });

// ─────────────────────────────────────────────────
//  Intersection-based fade-in for cards
// ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(
    ".stat-card, .quick-card, .nutrition-card, .feature-card, .sidebar-card"
  );
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          entry.target.style.animationDelay = `${i * 50}ms`;
          entry.target.style.animation = "fadeUp .5s ease both";
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  cards.forEach(card => observer.observe(card));
});

// ══════════════════════════════════════════════════════════════
//  DAILY HEALTH TRACKER
// ══════════════════════════════════════════════════════════════

const TRACKER_STORAGE_KEY = "hg_tracker_history";
const RING_CIRCUMFERENCE   = 2 * Math.PI * 26;   // r=26
let selectedMood = "";

// ─────────────────────────────────────────────────
//  Init tracker on DOM ready
// ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Set today's date in the date picker
  const dateInput = document.getElementById("trackerDate");
  if (dateInput) {
    const today = new Date().toISOString().split("T")[0];
    dateInput.value = today;
    dateInput.addEventListener("change", () => {
      const label = document.getElementById("trackerDateLabel");
      if (label) {
        const d = new Date(dateInput.value);
        label.textContent = d.toLocaleDateString(undefined, { weekday:"long", month:"short", day:"numeric" });
      }
    });
  }

  // Init all rings at 0
  ["steps","sleep","pulse","spo2","water","calories"].forEach(id => setRing(id, 0));

  // Load and render history
  renderTrackerHistory();

  // Update nav dot if history exists
  updateNavDot();

  // Add BP sys listener too
  const bpSys = document.getElementById("t-bp-sys");
  if (bpSys) bpSys.addEventListener("input", updateBPStatus);
});

// ─────────────────────────────────────────────────
//  Ring gauge helpers
// ─────────────────────────────────────────────────
function setRing(id, pct) {
  const ring = document.getElementById(`ring-${id}`);
  const pctEl = document.getElementById(`pct-${id}`);
  if (!ring) return;
  const clamped   = Math.min(Math.max(pct, 0), 100);
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped / 100);
  ring.style.strokeDasharray  = RING_CIRCUMFERENCE;
  ring.style.strokeDashoffset = dashOffset;
  ring.style.stroke = `var(--clr)`;
  if (pctEl) pctEl.textContent = Math.round(clamped) + "%";
}

function updateMetricRing(id, value, goal) {
  const pct = goal > 0 ? (parseFloat(value) / goal) * 100 : 0;
  setRing(id, pct);

  // Simple status labels
  const statusEl = document.getElementById(`status-${id}`);
  if (!statusEl) return;
  if (!value || value === "") { statusEl.innerHTML = ""; return; }

  const v = parseFloat(value);
  const statusMap = {
    steps:    v >= 10000 ? ["excellent","Goal reached! 🎉"]
            : v >= 7500  ? ["good",     "Almost there!"]
            : v >= 5000  ? ["moderate", "Halfway — keep going!"]
            :              ["low",      "Keep moving 🚶"],
    sleep:    v >= 7 && v <= 9 ? ["excellent","Optimal sleep 😴"]
            : v >= 6           ? ["moderate",  "Slightly below target"]
            : v > 9            ? ["moderate",  "Slightly more than needed"]
            :                    ["low",        "Too little sleep ⚠️"],
    water:    v >= 8 ? ["excellent","Hydrated! 💧"] : v >= 5 ? ["moderate","Drink more water"] : ["low","Low hydration ⚠️"],
    calories: v >= 1600 && v <= 2400 ? ["excellent","On track 🔥"] : v < 1200 ? ["low","Too low"] : ["moderate","Monitor intake"],
  };
  const entry = statusMap[id];
  if (entry) {
    const [cls, msg] = entry;
    statusEl.innerHTML = `<span class="ms-status ms-${cls}">${msg}</span>`;
  }
}

// ─────────────────────────────────────────────────
//  Blood Pressure status + bar marker
// ─────────────────────────────────────────────────
function updateBPStatus() {
  const sys = parseFloat(document.getElementById("t-bp-sys")?.value) || 0;
  const dia = parseFloat(document.getElementById("t-bp-dia")?.value) || 0;
  const el  = document.getElementById("status-bp");
  const marker = document.getElementById("bpMarker");
  if (!sys && !dia) { if (el) el.innerHTML = ""; return; }

  let category, cls, pct;
  if      (sys < 120 && dia < 80)  { category="Normal";        cls="excellent"; pct=12;  }
  else if (sys < 130 && dia < 80)  { category="Elevated";      cls="moderate";  pct=37;  }
  else if (sys < 140 || dia < 90)  { category="High Stage 1";  cls="low";       pct=62;  }
  else if (sys >= 180 || dia >= 120){ category="Crisis ⚠️";    cls="critical";  pct=92;  }
  else                              { category="High Stage 2";  cls="low";       pct=80;  }

  if (el)     el.innerHTML   = `<span class="ms-status ms-${cls}">${sys}/${dia} mmHg — ${category}</span>`;
  if (marker) marker.style.left = pct + "%";
}

// ─────────────────────────────────────────────────
//  Pulse status
// ─────────────────────────────────────────────────
function updatePulseStatus(value) {
  const el = document.getElementById("status-pulse");
  if (!el) return;
  const v = parseFloat(value);
  if (!v) { el.innerHTML = ""; return; }
  let msg, cls;
  if      (v < 40)              { msg="Very low — seek care 🚨"; cls="critical"; }
  else if (v < 60)              { msg="Bradycardia (low)";       cls="low";      }
  else if (v <= 100)            { msg="Normal range ✅";         cls="excellent"; }
  else if (v <= 120)            { msg="Slightly elevated";       cls="moderate"; }
  else                          { msg="Tachycardia — high ⚠️";  cls="low";      }
  el.innerHTML = `<span class="ms-status ms-${cls}">${msg}</span>`;
}

// ─────────────────────────────────────────────────
//  SpO2 status
// ─────────────────────────────────────────────────
function updateSpO2Status(value) {
  const el = document.getElementById("status-spo2");
  if (!el) return;
  const v = parseFloat(value);
  if (!v) { el.innerHTML = ""; return; }
  let msg, cls;
  if      (v >= 95)  { msg="Normal oxygen level ✅"; cls="excellent"; }
  else if (v >= 90)  { msg="Mildly low — monitor ⚠️"; cls="moderate"; }
  else               { msg="Critically low — seek care 🚨"; cls="critical"; }
  el.innerHTML = `<span class="ms-status ms-${cls}">${msg}</span>`;
}

// ─────────────────────────────────────────────────
//  Mood tracker
// ─────────────────────────────────────────────────
function setMood(btn) {
  selectedMood = btn.dataset.mood;
  document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("mood-active"));
  btn.classList.add("mood-active");
  const label = document.getElementById("moodSelected");
  if (label) label.textContent = selectedMood;
}

// ─────────────────────────────────────────────────
//  Collect tracker data from DOM
// ─────────────────────────────────────────────────
function collectTrackerData() {
  return {
    date:     document.getElementById("trackerDate")?.value || new Date().toISOString().split("T")[0],
    steps:    document.getElementById("t-steps")?.value    || "",
    sleep:    document.getElementById("t-sleep")?.value    || "",
    bpSys:    document.getElementById("t-bp-sys")?.value   || "",
    bpDia:    document.getElementById("t-bp-dia")?.value   || "",
    pulse:    document.getElementById("t-pulse")?.value    || "",
    spo2:     document.getElementById("t-spo2")?.value     || "",
    water:    document.getElementById("t-water")?.value    || "",
    weight:   document.getElementById("t-weight")?.value   || "",
    weightUnit: document.getElementById("t-weight-unit")?.value || "kg",
    calories: document.getElementById("t-calories")?.value || "",
    mood:     selectedMood,
    notes:    document.getElementById("t-notes")?.value    || "",
    savedAt:  new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"}),
  };
}

// ─────────────────────────────────────────────────
//  Save tracker entry to localStorage
// ─────────────────────────────────────────────────
function saveTrackerEntry() {
  const data = collectTrackerData();
  const hasData = [data.steps, data.sleep, data.bpSys, data.pulse, data.spo2, data.water, data.calories]
                  .some(v => v !== "");
  if (!hasData) { showToast("⚠️ Enter at least one metric before saving.", "warning"); return; }

  const history = getTrackerHistory();
  // Replace entry for same date if exists
  const idx = history.findIndex(e => e.date === data.date);
  if (idx >= 0) history[idx] = data; else history.unshift(data);
  // Keep last 30 days
  const trimmed = history.slice(0, 30);
  localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(trimmed));

  renderTrackerHistory();
  updateNavDot();
  showToast("✅ Health log saved successfully!", "success");
}

// ─────────────────────────────────────────────────
//  Load & Render history
// ─────────────────────────────────────────────────
function getTrackerHistory() {
  try { return JSON.parse(localStorage.getItem(TRACKER_STORAGE_KEY)) || []; }
  catch { return []; }
}

function renderTrackerHistory() {
  const history = getTrackerHistory();
  const container = document.getElementById("trackerHistoryBody");
  const emptyState = document.getElementById("trackerEmptyState");
  if (!container) return;

  if (!history.length) {
    if (emptyState) emptyState.style.display = "flex";
    return;
  }
  if (emptyState) emptyState.style.display = "none";

  const rows = history.slice(0, 10).map(e => {
    const bp = e.bpSys && e.bpDia ? `${e.bpSys}/${e.bpDia}` : "—";
    const moodEmoji = {Great:"😄",Good:"🙂",Okay:"😐",Tired:"😴",Anxious:"😟",Unwell:"🤒"}[e.mood] || "—";
    return `
      <div class="history-row">
        <div class="history-date">
          <strong>${formatDate(e.date)}</strong>
          <small>${e.savedAt || ""}</small>
        </div>
        <div class="history-metrics">
          ${e.steps    ? `<span class="hm-chip" style="--hc:#3b82f6">👟 ${Number(e.steps).toLocaleString()}</span>` : ""}
          ${e.sleep    ? `<span class="hm-chip" style="--hc:#8b5cf6">😴 ${e.sleep}h</span>` : ""}
          ${e.bpSys    ? `<span class="hm-chip" style="--hc:#ef4444">❤️ ${bp}</span>` : ""}
          ${e.pulse    ? `<span class="hm-chip" style="--hc:#f59e0b">💓 ${e.pulse}bpm</span>` : ""}
          ${e.spo2     ? `<span class="hm-chip" style="--hc:#06b6d4">🫁 ${e.spo2}%</span>` : ""}
          ${e.water    ? `<span class="hm-chip" style="--hc:#0ea5e9">💧 ${e.water}gl</span>` : ""}
          ${e.weight   ? `<span class="hm-chip" style="--hc:#10b981">⚖️ ${e.weight}${e.weightUnit}</span>` : ""}
          ${e.calories ? `<span class="hm-chip" style="--hc:#f97316">🔥 ${e.calories}kcal</span>` : ""}
          ${e.mood     ? `<span class="hm-chip" style="--hc:#a855f7">${moodEmoji} ${e.mood}</span>` : ""}
        </div>
        ${e.notes ? `<div class="history-notes">"${e.notes}"</div>` : ""}
      </div>`;
  }).join("");

  container.innerHTML = rows;
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  const today = new Date().toISOString().split("T")[0];
  if (dateStr === today) return "Today";
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  if (dateStr === yesterday) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday:"short", month:"short", day:"numeric" });
}

function clearTrackerHistory() {
  if (!confirm("Clear all health logs? This cannot be undone.")) return;
  localStorage.removeItem(TRACKER_STORAGE_KEY);
  renderTrackerHistory();
  updateNavDot();
  showToast("🗑️ Health logs cleared.", "info");
}

// ─────────────────────────────────────────────────
//  Reset tracker form
// ─────────────────────────────────────────────────
function resetTracker() {
  ["t-steps","t-sleep","t-bp-sys","t-bp-dia","t-pulse","t-spo2","t-water","t-weight","t-calories"]
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  document.getElementById("t-notes") && (document.getElementById("t-notes").value = "");
  ["steps","sleep","pulse","spo2","water","calories"].forEach(id => {
    setRing(id, 0);
    const s = document.getElementById(`status-${id}`); if (s) s.innerHTML = "";
  });
  const bp = document.getElementById("status-bp"); if (bp) bp.innerHTML = "";
  const mk = document.getElementById("bpMarker");  if (mk) mk.style.left = "0%";
  selectedMood = "";
  document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("mood-active"));
  const moodLabel = document.getElementById("moodSelected"); if (moodLabel) moodLabel.textContent = "Not logged";
  closeTrackerAI();
  showToast("🔄 Tracker reset.", "info");
}

// ─────────────────────────────────────────────────
//  Nav dot indicator
// ─────────────────────────────────────────────────
function updateNavDot() {
  const dot = document.getElementById("navTrackerDot");
  if (!dot) return;
  const history = getTrackerHistory();
  const today = new Date().toISOString().split("T")[0];
  const loggedToday = history.some(e => e.date === today);
  dot.style.display = loggedToday ? "inline-block" : "none";
}

// ─────────────────────────────────────────────────
//  AI Analysis of tracker data
// ─────────────────────────────────────────────────
async function analyzeWithAI() {
  const data = collectTrackerData();
  const hasData = [data.steps, data.sleep, data.bpSys, data.pulse, data.spo2, data.water, data.calories]
                  .some(v => v !== "");
  if (!hasData) { showToast("⚠️ Enter your vitals first to get AI analysis.", "warning"); return; }

  const resultBox  = document.getElementById("trackerAiResult");
  const resultBody = document.getElementById("trackerAiBody");
  if (!resultBox || !resultBody) return;

  resultBox.classList.remove("d-none");
  resultBody.innerHTML = `<div class="tai-loading"><span></span><span></span><span></span></div>`;
  resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });

  // Build a natural language summary of vitals for the AI
  const lines = [];
  if (data.steps)    lines.push(`Steps walked: ${Number(data.steps).toLocaleString()}`);
  if (data.sleep)    lines.push(`Sleep: ${data.sleep} hours`);
  if (data.bpSys)    lines.push(`Blood pressure: ${data.bpSys}/${data.bpDia} mmHg`);
  if (data.pulse)    lines.push(`Pulse rate: ${data.pulse} bpm`);
  if (data.spo2)     lines.push(`Oxygen level (SpO2): ${data.spo2}%`);
  if (data.water)    lines.push(`Water intake: ${data.water} glasses`);
  if (data.weight)   lines.push(`Weight: ${data.weight} ${data.weightUnit}`);
  if (data.calories) lines.push(`Calories consumed: ${data.calories} kcal`);
  if (data.mood)     lines.push(`Mood: ${data.mood}`);
  if (data.notes)    lines.push(`Notes: ${data.notes}`);

  const message =
    `Please analyze my daily health tracker readings for ${data.date} and provide a personalised health analysis:\n\n` +
    lines.join("\n") + "\n\n" +
    "Please provide: 1) Overall health status assessment, 2) What looks good, " +
    "3) Areas of concern with advice, 4) Specific recommendations to improve tomorrow's readings, " +
    "5) Any urgent flags that need medical attention.";

  try {
    const res  = await fetch("/api/chat", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ message })
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error);

    let html = json.response;
    if (typeof marked !== "undefined") {
      marked.setOptions({ breaks: true, gfm: true });
      html = marked.parse(json.response);
    }
    resultBody.innerHTML = html;
  } catch (err) {
    resultBody.innerHTML = `<p class="text-danger">⚠️ Could not get AI analysis: ${err.message}</p>`;
  }
}

function closeTrackerAI() {
  const box = document.getElementById("trackerAiResult");
  if (box) box.classList.add("d-none");
}
