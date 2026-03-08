# VoiceMirror

> Built by Hackathon Agents

## What is this?

**VoiceMirror** is a web app that helps full-time dementia caregivers detect early burnout and interoceptive decline by analyzing the prosodic features of daily 90-second voice check-ins — capturing w

## Solution

VoiceMirror gives caregivers an external record of how they are actually doing — captured from their voice, not their self-perception — so that deterioration becomes visible before it becomes a crisis. For the first time, a caregiver can walk into a medical appointment with a month of objective body-state data instead of answering "how are you?" with a reflexive "fine."

---

## Tech Stack

- **Framework**: React 18 + Vite 5
- **Key Dependencies**:
  - `react` / `react-dom` — UI rendering
  - `react-router-dom` — client-side routing between Onboarding / CheckIn / Dashboard / Brief pages
  - `chart.js` + `react-chartjs-2` — multi-line prosody timeline chart with anomaly band overlays
  - `pitchy` — autocorrelation-based pitch detection in the browser; works directly on `Float32Array` from Web Audio API `AnalyserNode`
  - `tailwindcss` — utility-first styling; no external component library to minimize bundle size
  - `uuid` — generate device-local UUID on first use, stored in localStorage as the user identity key
  - `vite-plugin-pwa` — generates `manifest.json` and service worker for PWA installation ("Add to Home Screen")
- **AI/API Strategy**: None. All processing is client-side. Voice features are extracted using the Web Audio API (`AnalyserNode`, `MediaRecorder`). No audio leaves the device. No external API keys required.
- **Build/Verify Command**: `npm run build` (Vite builds to `dist/`; verify with `npm run preview`)

---

## Getting Started

```bash
npm install
npm run dev
```

## Project Structure

```
demo/
├── index.html                        # Vite entry point; references /src/main.jsx
├── vite.config.js                    # Vite config with react plugin + PWA plugin
├── tailwind.config.js                # Tailwind content paths
├── postcss.config.js                 # Required by Tailwind
├── package.json                      # Dependencies and scripts
├── .env.example                      # Empty — no external credentials required
├── public/
│   ├── manifest.json                 # PWA manifest (name, icons, theme_color, display: standalone)
│   └── icons/
│       ├── icon-192.png              # PWA icon 192×192
│       └── icon-512.png              # PWA icon 512×512
└── src/
    ├── main.jsx                      # React DOM root render + BrowserRouter
    ├── App.jsx                       # Route definitions (/, /checkin, /dashboard, /brief)
    ├── index.css                     # Tailwind directives + global print styles
    ├── data/
    │   └── prompts.js                # Array of 28 rotating body-state prompt strings (keyed by day-of-month % 28)
    ├── services/
    │   ├── audioRecorder.js          # getUserMedia + MediaRecorder lifecycle; returns raw AudioBuffer
    │   ├── prosodyExtractor.js       # Core DSP: pitch detection (pitchy), RMS energy, pause detection, per-session aggregation
    │   ├── dataStore.js              # localStorage read/write for ProsodyRecord[], BaselineProfile, UserProfile; typed API
    │   ├── baselineModel.js          # Rolling 14-day mean/std computation; z-score + AnomalySignal generation
    │   └── briefTemplates.js         # Rule-based sentence templates: (dimension, z-score range) → plain-English string
    ├── hooks/
    │   ├── useRecorder.js            # React hook wrapping audioRecorder.js; exposes {start, stop, isRecording, elapsed}
    │   ├── useDataStore.js           # React hook wrapping dataStore.js; exposes {sessions, baseline, addSession, userProfile}
    │   └── usePWAInstall.js          # Captures beforeinstallprompt event; exposes {canInstall, install}
    ├── components/
    │   ├── ProgressArc.jsx           # SVG circular arc filling over 90s; accepts elapsed/total props
    │   ├── RecordButton.jsx          # Large circular tap target; pulse animation while recording; integrates ProgressArc
    │   ├── PromptCard.jsx            # Displays today's rotating body-state prompt string
    │   ├── TimelineChart.jsx         # Chart.js multi-line chart; normalized to baseline; anomaly band shading
    │   ├── DayTooltip.jsx            # Per-day tooltip overlay: date, anomaly badge, one-sentence interpretation
    │   ├── AnomalyBadge.jsx          # Color-coded badge: normal (green) / watch (amber) / alert (red)
    │   ├── TrendSummary.jsx          # "Recent trend" sentence above chart derived from last-7-day z-scores
    │   ├── StreakIndicator.jsx       # Consecutive-day recording streak count; no guilt messaging for gaps
    │   ├── BriefForm.jsx             # One-time form: caregiver name, condition, clinician name, appointment date
    │   ├── Navigation.jsx            # Bottom nav bar: CheckIn / Dashboard / For Your Doctor tabs
    │   └── InstallBanner.jsx         # "Add to Home Screen" prompt (shown once, dismissible)
    └── pages/
        ├── Onboarding.jsx            # First-visit landing: headline + 3-sentence explainer + Get Started CTA
        ├── CheckIn.jsx               # Daily check-in: PromptCard + RecordButton + post-recording micro-feedback
        ├── Dashboard.jsx             # Timeline view: TrendSummary + TimelineChart + StreakIndicator
        └── Brief.jsx                 # Print-ready brief: triggers window.print(); rendered in new tab via route /brief
```

---

---

*This project was built autonomously by Hackathon Agents — an AI system that discovers problems, designs products, and builds demos without human intervention.*
