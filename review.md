# Project Review

## Product Type: web_app

## Verdict: PASS

## Structure Check

All expected files are present and accounted for:

- src/services/audioRecorder.js — present
- src/services/prosodyExtractor.js — present
- src/services/dataStore.js — present
- src/services/baselineModel.js — present
- src/services/briefTemplates.js — present
- src/data/prompts.js — present
- src/hooks/useRecorder.js — present
- src/hooks/useDataStore.js — present
- src/hooks/usePWAInstall.js — present
- src/components/ProgressArc.jsx — present
- src/components/AnomalyBadge.jsx — present
- src/components/PromptCard.jsx — present
- src/components/StreakIndicator.jsx — present
- src/components/RecordButton.jsx — present
- src/components/DayTooltip.jsx — present
- src/components/TrendSummary.jsx — present
- src/components/TimelineChart.jsx — present
- src/components/BriefForm.jsx — present
- src/components/Navigation.jsx — present
- src/components/InstallBanner.jsx — present
- src/pages/Onboarding.jsx — present
- src/pages/CheckIn.jsx — present
- src/pages/Dashboard.jsx — present
- src/pages/Brief.jsx — present
- src/App.jsx — present
- src/main.jsx — present

Entry point: index.html -> src/main.jsx -> BrowserRouter -> App.jsx. Correctly configured.

Configuration files: package.json, vite.config.js present and correct. PWA icons (icon-192.png, icon-512.png) present in public/icons/.

## Integration Check

**Audio Recording (audioRecorder.js + useRecorder.js)**
Real browser Web Audio API used throughout. useRecorder calls `navigator.mediaDevices.getUserMedia({ audio: true })` for microphone access. audioRecorder.js uses `new AudioContext({ sampleRate })`, `createMediaStreamSource`, `createAnalyser`, `AnalyserNode.getFloatTimeDomainData` — all real browser APIs. No mock implementations.

**Prosody Extraction (prosodyExtractor.js)**
Real DSP pipeline: imports `PitchDetector` from `pitchy` library (package.json confirms `pitchy: ^4.1.0`). Computes pitch variance, RMS energy, speech tempo via energy envelope onset detection, pause frequency, and monotone index from real PCM data. No simulated values.

**Data Storage (dataStore.js)**
Real localStorage CRUD: uses `localStorage.getItem`, `localStorage.setItem`, `JSON.parse`, `JSON.stringify`. Integrates uuid for device ID generation. No mock storage.

**Baseline Model (baselineModel.js)**
Pure statistical functions: mean, std dev, z-score computation, linear slope. No external calls. Requires 7 valid sessions minimum before baseline is established.

**Brief Generation (briefTemplates.js)**
Rule-based text generation using real localStorage data (sessions, baseline). No LLM calls. Uses `computeLinearSlope` from baselineModel for trend detection.

**Timeline Chart (TimelineChart.jsx)**
Uses `react-chartjs-2` Line component with chart.js registered scales and `chartjs-plugin-annotation` for anomaly zone bands. Package.json confirms `chart.js: ^4.5.1`, `react-chartjs-2: ^5.3.1`, `chartjs-plugin-annotation: ^3.1.0`.

**PWA Install (usePWAInstall.js + vite.config.js)**
Listens for `beforeinstallprompt` browser event. VitePWA plugin configured with `generateSW` mode, web manifest, and icons. Service worker generated at build time.

## Functionality Check

**Routes**
- `/` → Onboarding — correctly mapped in App.jsx; redirects to /checkin if onboardingComplete
- `/checkin` → CheckIn — correctly mapped
- `/dashboard` → Dashboard — correctly mapped
- `/brief` → Brief — correctly mapped; standalone mode (no nav chrome)

**Data Flow: recording → prosody → localStorage → dashboard**
1. CheckIn calls `useRecorder.start()` which invokes `getUserMedia` and `createRecorder`
2. On stop: `recorder.stop()` returns `{ pcmBuffer, sampleRate }` from AnalyserNode frames
3. `extractProsody(pcmBuffer, sampleRate, { date, promptId })` runs full DSP pipeline synchronously
4. `addSession(record)` calls `dataStore.saveSession` which writes to localStorage and recomputes baseline
5. Dashboard reads via `useDataStore` which initializes from localStorage and recomputes `anomalySignals`, `gapMap`, `streak`
6. TimelineChart renders z-score normalized lines per dimension using chart.js

**Brief Generation**
Brief.jsx loads real data from useDataStore (sessions, baseline, anomalySignals, userProfile), calls `generateExecutiveSummary`, `getDimensionTrendRows`, `getDataConfidenceNote` — all template functions operating on real localStorage data. Triggers `window.print()` after 500ms on mount.

**One-session-per-day enforcement**
CheckIn.useEffect on mount: if `sessions.some(s => s.date === today)`, redirects to /dashboard. Correct.

**Baseline gating**
Dashboard and TimelineChart both check `!baseline` and render appropriate "building baseline" states when fewer than 7 valid sessions exist.

**Minor observation (non-blocking)**
RecordButton hardcodes `const RECORD_DURATION = 60` seconds for the ProgressArc display (line 3), while CheckIn uses `RECORD_DURATION_MS = 90000` (90 seconds) for the auto-stop timer. The arc will visually fill and stop at 60s but recording continues until 90s. The arc will show 100% for the final 30 seconds of recording. This is a cosmetic inconsistency, not a functional break.

## Build/Verification Status

PASS

```
> demo@0.0.0 build
> vite build

vite v7.3.1 building client environment for production...
✓ 96 modules transformed.
dist/index.html        0.57 kB │ gzip:   0.34 kB
dist/assets/index.css 26.04 kB │ gzip:   5.53 kB
dist/assets/index.js 492.43 kB │ gzip: 162.65 kB
✓ built in 943ms

PWA v1.2.0
mode      generateSW
precache  7 entries (507.01 KiB)
dist/sw.js + dist/workbox-*.js generated
```

Zero errors, zero warnings.

## Issues Found

1. Issue: RecordButton ProgressArc uses RECORD_DURATION=60s but CheckIn auto-stop fires at 90s — the arc visually completes 30 seconds before recording ends — File: src/components/RecordButton.jsx line 3, src/pages/CheckIn.jsx line 12 — Severity: non-blocking — Fix: Change RecordButton's `RECORD_DURATION` constant from 60 to 90 to match the actual recording window.
