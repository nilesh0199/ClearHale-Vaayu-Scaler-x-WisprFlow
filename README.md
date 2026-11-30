# ClearHale Vayu (वायु)

**Voice-First Clean Air Intelligence for Bharat**  
*Built for the Scaler x Wispr Flow Hackathon*

<p align="center">
  <img src="https://img.shields.io/badge/Hackathon-Scaler_x_Wispr_Flow-0284c7?style=for-the-badge&labelColor=075985" alt="Scaler x Wispr Flow Hackathon" />
  &nbsp;
  <img src="https://img.shields.io/badge/Next.js-15.1-black?style=for-the-badge&logo=next.js" alt="Next.js 15" />
  &nbsp;
  <img src="https://img.shields.io/badge/Wispr_Flow-Voice_First-10b981?style=for-the-badge" alt="Wispr Flow Voice First" />
  &nbsp;
  <img src="https://img.shields.io/badge/Telemetry-OpenAQ_v3_Live-059669?style=for-the-badge" alt="OpenAQ Live" />
  &nbsp;
  <img src="https://img.shields.io/badge/Docker-Ready-2496ed?style=for-the-badge&logo=docker" alt="Docker Ready" />
  &nbsp;
  <img src="https://img.shields.io/badge/Tests-132%20Passing-emerald?style=for-the-badge" alt="132 Tests Passing" />
</p>

> **ClearHale Vayu (वायु)** transforms hazardous urban air telemetry into zero-typing, actionable health decisions for Indian families. By pairing **Wispr Flow voice dictation** with **sub-second Groq Llama-3** inference and **Google Gemini 2.0 Flash** vernacular multilingual intelligence, ClearHale removes the keyboard barrier so anyone across Bharat can protect their family from winter smog inversions.

[Idea Deck PDF](ClearHale_Vayu_Idea_Deck.pdf) • [Demo Video Script](ClearHale_Vayu_Demo_Video_Script.pdf) • [Vercel Deployment Guide](VERCEL_DEPLOYMENT.md) • [Local Setup Guide](SETUP.md)

---

<p align="center">
  <img src="docs/screenshots/01-home-desktop.png" width="820" alt="ClearHale Vayu Desktop Dashboard with 24-Hour Forecast & Clean Air Guidance" />
</p>

<p align="center">
  <img src="docs/screenshots/05-home-mobile.png" width="195" alt="Mobile Home Screen" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/06-plan-mobile.png" width="195" alt="Mobile Action Plan Simulator" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/07-care-mobile.png" width="195" alt="Mobile Guided Breathing Care" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/08-share-poster.png" width="195" alt="Family Action Plan Sharing Poster" />
</p>

---

## 🎯 The Public Health Crisis in Bharat

During severe winter smog episodes across Indian metropolitan regions, ground-level **thermal inversions** trap combustion soot ($\text{PM}_{2.5}$, $\text{PM}_{10}$) and toxic gases directly in the human breathing zone. Over 1.4 billion people breathe air exceeding WHO safety limits, with 14 of the world's 20 most polluted cities situated in India.

Most existing weather applications fail Indian citizens in three major ways:
1. **Abstract Numbers in English:** Displaying "AQI 324" means nothing to an anxious mother or senior citizen.
2. **High Digital & Keyboard Barriers:** Complex English data tables and tiny search bars exclude millions of vernacular users across Bharat.
3. **Contradictory & Hazardous Advice:** Showing "Severe Smog" right beside "Great morning for a jog", encouraging dangerous lung exposure.

**ClearHale Vayu** replaces guesswork with a **voice-first, zero-typing interface**, deterministic outdoor guidance, and physical room simulation.

---

## 🚀 Key Prototype Features

### 1. Zero-Typing Voice-First Onboarding & Setup
* **Hands-Free Setup**: Users select their language, speak their city (*"Pune"*, *"Delhi"*), and state their household profile (*"Whole Family"*, *"Asthma patient at home"*) in under 15 seconds without typing a single character.
* **Wispr Flow Dictation**: High-accuracy voice capture calibrated for Indian conversational cadences and accents.
* **Dual-Tier Speech Engine**: Web Speech API client synthesis paired with backend Groq Whisper (`whisper-large-v3`) transcription for instantaneous voice comprehension.

### 2. Automatic Voice & UI Action Synchronization
* **Truly Voice-Operated**: Spoken user commands intelligently steer the interface state:
  * Saying *"I want to practise breathing"* (or *"प्राणायाम करना है"*) smoothly transitions to the **Care → Breathe** tab and launches the interactive 4-second box-breathing timer.
  * Asking *"What is PM2.5?"* smoothly glides to **Care → Terms** and pops open plain-language scientific explanations with real-world analogies.
* **Context Preservation**: Spoken interactions automatically store full conversational transcripts in the background Ask tab.

### 3. Hyperlocal Ground Station Telemetry (OpenAQ v3)
* **Direct CPCB / DPCC Ingest**: Connects to the OpenAQ v3 physical monitor network, pulling real-time hourly telemetry from official government reference stations.
* **Spatial Guardrails**: Enforces a strict 25 km geodetic Haversine radius with wrong-city protection (e.g., Pune coordinates never bind to Mumbai monitors).
* **Multi-Station Inverse-Distance Consensus**: Synthesizes nearby stations within major urban centers into a reliable consensus to guard against single-station sensor anomalies.
* **Open-Meteo Model Assimilation**: When physical sensors are out of range or undergoing maintenance, seamlessly assimilates high-resolution global atmospheric forecasts with transparent provenance badges (*"Measured"* vs *"Forecast Estimate"*).

### 4. 24-Hour Diurnal Planner & Cleanest Waking Window
* **Thermal Inversion Avoidance**: Identifies the cleanest 2-hour window strictly within waking hours (7 AM – 11 PM), steering families away from hazardous nocturnal inversion peaks.
* **Single Source of Truth Guidance**: Deterministically maps $\text{PM}_{2.5}$ into three unambiguous outdoor recommendations (`go` $\le 60\ \mu\text{g/m}^3$, `light-only` $61\text{--}90\ \mu\text{g/m}^3$, `avoid` $>90\ \mu\text{g/m}^3$), mathematically eliminating contradictory advice.

### 5. Multilingual Intelligence for 6 Indian Languages
* **Native Vernacular Scripts**: Complete user interface, action plans, and voice synthesis support for **Hindi (`hi`)**, **Marathi (`mr`)**, **Bengali (`bn`)**, **Tamil (`ta`)**, **Telugu (`te`)**, and **English (`en`)**.
* **Dual-Language `<Bi />` Typography**: Synchronized bilingual layout paired with English terms, eliminating confusing transliteration and boosting accessibility for multi-generational Indian families.
* **Hybrid AI Routing**: Routes English and Hindi queries to **Groq Llama-3.3-70B** for sub-second streaming, and regional scripts to **Google Gemini 2.0 Flash** for cultural and linguistic nuance.

### 6. Guided Respiratory Care & Emergency Intercept
* **Doctor-Backed Pranayama**: Animated 4-phase box-breathing pacer (*Inhale 4s, Hold 4s, Exhale 4s, Rest 4s*) to reduce lung irritation.
* **Clinical Triage Guardrails**: Client- and server-side safety filters intercept acute respiratory symptoms (e.g., chest tightness, cyanosis, severe asthma flare-ups, *सीने में दर्द*) and surface an immediate `tel:112` emergency call trigger with zero AI latency.
* **Pediatric Safety**: Automatically suppresses N95 mask recommendations for infants under 2 years old (suffocation risk) and flags high-risk household members.

### 7. Multi-Band Community WhatsApp Awareness Posters
* **High-Impact 4:5 Visual Cards**: Generates downloadable family action posters tailored to the current smog band.
* **Color-Matched QR Codes**: Each poster features a Duolingo-inspired rounded QR code whose foreground dots and viewfinder brackets synchronize to the exact band text color, linking friends and neighbors directly to the live app.

---

## 📋 Hackathon Submission Alignment

| Submission Requirement | Implementation Details | Status |
| :--- | :--- | :---: |
| **Codebase (Required)** | Public GitHub repository containing root `docker-compose.yml`. Running `docker compose up` starts the Next.js production server on port 3000. All environment variables documented. | ✅ Ready |
| **Video Walkthrough (Required)** | 120-second mobile screen walkthrough showing voice onboarding, live telemetry, and voice-driven UI sync. Script available: [ClearHale_Vayu_Demo_Video_Script.pdf](ClearHale_Vayu_Demo_Video_Script.pdf). | 🎬 Ready |
| **Idea Deck (Required)** | Complete 6-slide landscape PDF covering Problem & Solution, TAM/SAM/SOM, Downstream Dependencies (risks & mitigations), and Rollout/GTM Plan: [ClearHale_Vayu_Idea_Deck.pdf](ClearHale_Vayu_Idea_Deck.pdf). | ✅ Ready |
| **Deployed Link (Optional)** | Production deployment ready for Vercel with zero-configuration serverless support. | 🌐 Ready |

---

## 🐳 Quickstart: Docker Compose (Single Command)

Start the entire application locally with a single command:

```bash
docker compose up
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 💻 Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/nilesh0199/ClearHale-Vaayu-Scaler-x-WisprFlow.git
   cd ClearHale-Vaayu-Scaler-x-WisprFlow
   npm install
   ```

2. **Configure Environment Variables**:
   ```bash
   cp .env.example .env.local
   ```
   Add your free API keys for Groq, Gemini, and OpenAQ (see table below).

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Run the automated test suite**:
   ```bash
   npm test
   ```

---

## 🔑 Environment Variables & Required APIs

| Service | Variable | Purpose | Free Key Link |
| :--- | :--- | :--- | :--- |
| **Groq API** | `GROQ_API_KEY` | Sub-second Llama 3.3 70B inference & Whisper STT | [console.groq.com/keys](https://console.groq.com/keys) |
| **Google Gemini** | `GEMINI_API_KEY` | Vernacular regional translations & multimodal TTS | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| **OpenAQ v3** | `OPENAQ_API_KEY` | Live CPCB/DPCC ground station physical telemetry | [explore.openaq.org/register](https://explore.openaq.org/register) |
| **Wispr Flow** | *(Integrated)* | Hands-free voice dictation engine | [wisprflow.ai](https://wisprflow.ai/) |
| **Firebase** | `NEXT_PUBLIC_FIREBASE_*` | Optional Google Sign-In and profile sync | [console.firebase.google.com](https://console.firebase.google.com/) |

*Even if API keys are omitted, ClearHale Vayu operates cleanly using built-in Open-Meteo forecasts and high-fidelity scientific templates.*

---

## 🧪 Automated Test Coverage

The codebase is protected by **132 automated test cases across 32 test suites**, validating mathematical formulas, contrast standards, voice intent routing, and boundary edge cases:

* `content-consistency.test.mjs`: Single source of truth outdoor guidance, CPCB boundaries, 41-case contradiction matrix.
* `voice-intent-router.test.mjs`: Voice intent routing across all 6 languages, Pranayama synchronization, PM2.5 terms navigation, and emergency triage.
* `contrast.test.mjs`: WCAG 2.1 AA/AAA mathematical contrast ratios across all 6 smog bands and themes.
* `token-enforcement.test.mjs`: AST design token linter enforcing zero unapproved raw hexes or off-theme utilities.
* `cities-coverage.test.mjs`: Geodetic resolution across 200+ Indian cities and regional language mappings.
* `action-catalog.test.mjs`: Scientific grounding of all 34 actions against WHO, EPA, and CPCB standards.
* `openaq-integration.test.mjs`: OpenAQ v3 physical monitor ingest, 25 km geodetic fence, wrong-city guard (Pune vs Mumbai), rate limit backoff.
* `provider-routing.test.mjs`: Dual AI streaming router, failover mechanics, and circuit breaker cooldowns.
* `security-and-voice.test.mjs`: OWASP security headers, input sanitization, medical triage safety intercepts.
* `home-sticky-layout.test.mjs`: Responsive layout and mobile view verification.

---

## 🔬 Scientific & Mathematical Foundations

### 1. CPCB National AQI Breakpoints (Piecewise Linear Formula)
ClearHale calculates sub-indices from measured particulate concentrations using statutory Central Pollution Control Board (CPCB) concentration breakpoints:
$$I_p = \frac{I_{\text{hi}} - I_{\text{lo}}}{B_{\text{hi}} - B_{\text{lo}}} (C_p - B_{\text{lo}}) + I_{\text{lo}}$$

| Category | Concentration Breakpoint ($C_p$) | Sub-Index Range ($I_{\text{lo}} - I_{\text{hi}}$) | Action Recommendation |
| :--- | :---: | :---: | :---: |
| **Good** | $0 - 30\ \mu\text{g/m}^3$ | $0 - 50$ | `go` (Unrestricted outdoor activity) |
| **Satisfactory** | $31 - 60\ \mu\text{g/m}^3$ | $51 - 100$ | `go` (Safe for normal workouts) |
| **Moderate** | $61 - 90\ \mu\text{g/m}^3$ | $101 - 200$ | `light-only` (Move vigorous cardio indoors) |
| **Poor** | $91 - 120\ \mu\text{g/m}^3$ | $201 - 300$ | `avoid` (Wear N95 outdoors, keep windows closed) |
| **Very Poor** | $121 - 250\ \mu\text{g/m}^3$ | $301 - 400$ | `avoid` (Run air filtration, avoid exertion) |
| **Severe** | $> 250\ \mu\text{g/m}^3$ | $401 - 500$ | `avoid` (Hazardous; seal living spaces) |

### 2. Room Air Filtration Clearance (CADR Decay Model)
Room particle reduction and clearance times are modeled using single-compartment mass balance differential decay:
$$t = \left(-\ln(1 - \eta) \times \frac{V}{\text{CADR}}\right) \times 60$$
Where $\eta$ is target fractional reduction (e.g. $0.80$ for $80\%$), $V$ is room volume in $\text{m}^3$, $\text{CADR}$ is Clean Air Delivery Rate in $\text{m}^3/\text{hr}$, and $t$ is runtime in minutes.

---

## 🏛️ System Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER (Next.js 15)                       │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                 AppShell (React 19 + TypeScript)               │   │
│   │      AppContext (Language, Theme, Household Profile, Tab)      │   │
│   └────────────────────────────────────────────────────────────────┘   │
│                 │                                  │                   │
│                 ▼                                  ▼                   │
│   ┌───────────────────────────┐      ┌───────────────────────────┐     │
│   │    Domain Feature Hooks   │      │   Pure Compute Engine     │     │
│   │   (useAirQuality,         │ ────►│   (lib/outdoorGuidance.ts)│     │
│   │    useVoiceInput)         │      │  • CPCB Linear Breakpoint │     │
│   └───────────────────────────┘      │  • CADR & 4 ACH Decay     │     │
│                 │                    │  • Inhaled Particulate    │     │
│                 ▼                    │  • Exposure What-If Model │     │
│   ┌───────────────────────────┐      └───────────────────────────┘     │
│   │   Presentation Layer      │                    ▲                   │
│   │  • Pure Vector SVG Dial   │ ───────────────────┘                   │
│   │  • Dual-Lang Bilingual    │                                        │
│   │  • Color-Matched QR Share │                                        │
│   │  • Bharat Voice Orb       │                                        │
│   └───────────────────────────┘                                        │
└────────────────────────────────────────────────────────────────────────┘
                    │                                    │
           (REST API via proxy)                 (Local Persistence)
                    │                                    │
                    ▼                                    ▼
┌───────────────────────────────────────┐    ┌───────────────────────────┐
│        BACKEND LAYER (Serverless)     │    │    CLOUD LAYER (Firebase) │
│                                       │    │                           │
│   ┌───────────────────────────────┐   │    │  • Firebase Auth          │
│   │  Next.js 15 Route Handlers    │   │    │  • Firestore Database     │
│   │  • Strict CSP Security Headers│   │    │  • Per-User Ruleset       │
│   │  • OWASP IP Rate Limiting     │   │    │    (/users/{uid}/**)      │
│   │  • 15 KB Request Body Cap     │   │    └───────────────────────────┘
│   │  • Dual AI Engine Router      │   │
│   │    (Groq Llama / Gemini Flash)│   │
│   │  • OpenAQ v3 Physical Ingest  │   │
│   │  • Whisper Voice STT / TTS    │   │
│   └───────────────────────────────┘   │
└───────────────────────────────────────┘
```

---

## 📄 License

MIT License. Designed and developed for public clean air awareness and community health resilience across Bharat.
