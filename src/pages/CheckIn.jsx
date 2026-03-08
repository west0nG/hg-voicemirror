import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecorder } from '../hooks/useRecorder.js'
import { useDataStore } from '../hooks/useDataStore.js'
import { extractProsody } from '../services/prosodyExtractor.js'
import { getPrompt } from '../data/prompts.js'
import PromptCard from '../components/PromptCard.jsx'
import RecordButton from '../components/RecordButton.jsx'
import InstallBanner from '../components/InstallBanner.jsx'
import Navigation from '../components/Navigation.jsx'

const RECORD_DURATION_MS = 90000
const RECORD_DURATION_S = RECORD_DURATION_MS / 1000

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(880, ctx.currentTime)

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.2)

    oscillator.onended = () => {
      ctx.close().catch(() => {})
    }
  } catch (_) {
    // Audio not available — silent fail
  }
}

export default function CheckIn() {
  const navigate = useNavigate()
  const recorder = useRecorder()
  const { sessions, addSession } = useDataStore()

  const [phase, setPhase] = useState('idle') // 'idle' | 'recording' | 'processing' | 'done'
  const autoStopTimerRef = useRef(null)

  const today = new Date().toISOString().split('T')[0]
  const todayPrompt = getPrompt(new Date())

  // On mount: redirect if today is already recorded
  useEffect(() => {
    const alreadyDone = sessions.some((s) => s.date === today)
    if (alreadyDone) {
      navigate('/dashboard')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const clearAutoStop = useCallback(() => {
    if (autoStopTimerRef.current !== null) {
      clearTimeout(autoStopTimerRef.current)
      autoStopTimerRef.current = null
    }
  }, [])

  const handleStop = useCallback(async () => {
    clearAutoStop()

    const result = await recorder.stop()
    playChime()
    setPhase('processing')

    // Extract prosody synchronously (CPU-bound but fast enough for demo)
    const pcmBuffer = result?.pcmBuffer ?? new Float32Array(0)
    const sampleRate = result?.sampleRate ?? 44100

    const record = extractProsody(pcmBuffer, sampleRate, {
      date: today,
      promptId: todayPrompt.promptId,
    })

    addSession(record)
    setPhase('done')
  }, [clearAutoStop, recorder, today, todayPrompt.promptId, addSession])

  const handleStart = useCallback(async () => {
    await recorder.start()
    setPhase('recording')

    autoStopTimerRef.current = setTimeout(() => {
      handleStop()
    }, RECORD_DURATION_MS)
  }, [recorder, handleStop])

  // Cleanup on unmount
  useEffect(() => {
    return () => clearAutoStop()
  }, [clearAutoStop])

  // Session count for done screen
  // After addSession the sessions array in useDataStore is reloaded, so include today
  const sessionCount = sessions.filter((s) => s.date <= today).length

  // --- Render phases ---

  if (phase === 'recording') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center gap-6">
        <p className="text-slate-300 text-sm tracking-wide uppercase">Recording</p>
        <RecordButton
          isRecording={recorder.isRecording}
          elapsed={recorder.elapsed}
          total={RECORD_DURATION_S}
          onStart={handleStart}
          onStop={handleStop}
        />
        <p className="text-slate-500 text-xs">
          Auto-stops after 90 seconds
        </p>
      </div>
    )
  }

  if (phase === 'processing') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-slate-500 text-sm">Analyzing...</p>
      </div>
    )
  }

  if (phase === 'done') {
    const count = sessionCount + 1 // +1 because this session was just added
    const daysLeft = Math.max(0, 7 - count)
    const baselineReady = count >= 7

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <main className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
          <div className="max-w-sm w-full flex flex-col items-center text-center gap-6">

            {/* Success checkmark */}
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-8 h-8 text-green-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold text-slate-800">
                Recorded. Day {count} of your baseline.
              </h2>

              {count < 7 && (
                <p className="text-sm text-slate-500">
                  Check back in {daysLeft} {daysLeft === 1 ? 'day' : 'days'} to see your first patterns.
                </p>
              )}

              {count === 7 && (
                <p className="text-sm text-slate-500">
                  Your baseline is ready! View your first patterns.
                </p>
              )}

              {count > 7 && (
                <p className="text-sm text-slate-500">
                  Great consistency. Keep it up.
                </p>
              )}
            </div>

            {/* Dashboard link */}
            {count < 7 ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-sm font-medium cursor-not-allowed select-none">
                Dashboard unlocks in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
              </span>
            ) : count === 7 ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow transition-colors"
              >
                View your first patterns
              </button>
            ) : (
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow transition-colors"
              >
                View your timeline
              </button>
            )}

            {/* Baseline progress dots */}
            {count <= 7 && (
              <div className="flex gap-2 mt-2">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      i < count ? 'bg-blue-400' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </main>

        <InstallBanner />
        <Navigation activePage="checkin" />
      </div>
    )
  }

  // --- Idle phase (default) ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-24 gap-8">
        <div className="w-full max-w-sm">
          <PromptCard text={todayPrompt.text} />
        </div>

        {recorder.error && (
          <p className="text-sm text-red-500 text-center max-w-xs">
            {recorder.error}
          </p>
        )}

        <RecordButton
          isRecording={recorder.isRecording}
          elapsed={recorder.elapsed}
          total={RECORD_DURATION_S}
          onStart={handleStart}
          onStop={handleStop}
        />
      </main>

      <Navigation activePage="checkin" />
    </div>
  )
}
