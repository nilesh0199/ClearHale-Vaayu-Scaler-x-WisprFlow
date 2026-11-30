# ClearHale Vayu — Vercel Deployment & API Configuration Guide

This guide details all API keys required to deploy **ClearHale Vayu (वायु)** to **Vercel**, direct links to generate them, and step-by-step deployment instructions.

---

## 🔑 Complete List of APIs & Links

| API / Service | Environment Variable | Importance | Purpose in ClearHale Vayu | Direct Link to Get Key | Free Tier Limit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Groq Cloud API** | `GROQ_API_KEY` | **Required** (Primary AI) | Sub-second Llama 3.3 70B conversational reasoning, acute medical triage, and backend Whisper STT transcription. | [console.groq.com/keys](https://console.groq.com/keys) | 100% Free (14,400 req/day, 30 req/min) |
| **Google Gemini API** | `GEMINI_API_KEY` | **Required** (Vernacular AI) | Multilingual fluency across Hindi, Marathi, Bengali, Tamil, Telugu, multimodal voice TTS synthesis, and automatic zero-downtime failover. | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) | 100% Free (1,500 req/day, 15 req/min on `gemini-2.0-flash`) |
| **OpenAQ v3 API** | `OPENAQ_API_KEY` | **Recommended** (Ground Air) | Official CPCB/DPCC ground station physical monitor readings within 25 km. *(If omitted, app automatically falls back to Open-Meteo forecast)* | [explore.openaq.org/register](https://explore.openaq.org/register) | 100% Free API access |
| **Wispr Flow** | *(Integrated Voice)* | **Built-in** | Hands-free dictation for Indian accents. Runs via client Web Speech + backend Whisper STT. | [wisprflow.ai](https://wisprflow.ai/) | Web client ready |
| **Firebase** | `NEXT_PUBLIC_FIREBASE_*` | **Optional** (Cloud Auth) | Google One-Tap sign-in and cloud profile sync. *(If omitted, app runs 100% locally via localStorage)* | [console.firebase.google.com](https://console.firebase.google.com/) | Free Spark Plan |

---

## 📋 Vercel Environment Variables (Copy & Paste)

When setting up your Vercel project, add the following key-value pairs in **Project Settings &rarr; Environment Variables**:

### 1. Essential AI & Telemetry Keys
```ini
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=llama-3.3-70b-versatile
STT_MODEL=whisper-large-v3

GEMINI_API_KEY=AIzaSy_your_gemini_api_key_here
GEMINI_MODEL=gemini-2.0-flash
TTS_MODEL=gemini-2.0-flash

AI_PRIMARY=groq
AI_LANGUAGE_ROUTING={"en":"groq","hi":"groq","mr":"gemini","bn":"gemini","ta":"gemini","te":"gemini"}

OPENAQ_API_KEY=your_openaq_api_key_here
NEXT_PUBLIC_THEME_EXPERIMENT=true
```

### 2. Optional Firebase Keys (Only if using Google Sign-in)
```ini
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

---

## 🚀 How to Deploy on Vercel (Step-by-Step)

### Option A: Deploy via GitHub (Recommended)
1. **Push your code to GitHub**:
   ```bash
   git add .
   git commit -m "chore: prepare for vercel deployment and update dependencies"
   git push origin main
   ```
2. Go to [vercel.com/new](https://vercel.com/new) and log in.
3. Click **"Import"** next to your GitHub repository.
4. Under **Framework Preset**, Vercel will automatically detect **Next.js**.
5. Expand **Environment Variables** and paste the keys from the section above.
6. Click **"Deploy"**.
7. In ~60 seconds, Vercel will complete the build and provide your live public URL (e.g. `https://clearhale-vayu.vercel.app`).

---

### Option B: Deploy via Vercel CLI (Terminal)
If you prefer deploying directly from your computer without GitHub:
1. Run the Vercel deploy command in your project directory:
   ```bash
   npx vercel
   ```
2. Follow the interactive prompts:
   - *Set up and deploy?* &rarr; **y**
   - *Which scope?* &rarr; Select your account
   - *Link to existing project?* &rarr; **n** (or select if already created)
   - *Project name?* &rarr; `clearhale-vayu`
   - *Directory?* &rarr; `./`
3. Add your environment variables:
   ```bash
   npx vercel env add GROQ_API_KEY
   npx vercel env add GEMINI_API_KEY
   npx vercel env add OPENAQ_API_KEY
   ```
4. Deploy to production:
   ```bash
   npx vercel --prod
   ```

---

## 🛡️ Pre-Deployment Verification Completed
- ✅ `next.config.mjs` configured to support both Docker standalone and Vercel serverless functions.
- ✅ `vercel.json` added with explicit Next.js framework configuration.
- ✅ `npm run build` tested and passed with 0 errors across all 13 routes.
- ✅ `npm test` verified: 132/132 unit and E2E tests passing with 0 failures.
