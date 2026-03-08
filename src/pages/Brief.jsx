import { useEffect } from 'react'
import { useDataStore } from '../hooks/useDataStore'
import {
  generateExecutiveSummary,
  getDimensionTrendRows,
  getDataConfidenceNote,
} from '../services/briefTemplates'

const DIMENSION_DISPLAY_LABELS = {
  speechTempo: 'Speech Tempo',
  pitchVariance: 'Pitch Variance',
  vocalEnergy: 'Vocal Energy',
  monotoneIndex: 'Monotone Index',
  pauseFrequency: 'Pause Frequency',
}

function formatDate(isoString) {
  if (!isoString) return ''
  try {
    const d = new Date(isoString + (isoString.length === 10 ? 'T00:00:00' : ''))
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
  } catch (_) {
    return isoString
  }
}

function TrendArrow({ trend }) {
  if (trend === 'up') {
    return <span className="text-green-600 font-bold">↑</span>
  }
  if (trend === 'down') {
    return <span className="text-red-500 font-bold">↓</span>
  }
  return <span className="text-gray-400">→</span>
}

function AnomalyCell({ level, dayNum }) {
  const bg =
    level === 'alert'
      ? 'bg-red-200'
      : level === 'watch'
      ? 'bg-amber-200'
      : level === 'normal'
      ? 'bg-green-100'
      : 'bg-gray-100'

  return (
    <div className={`${bg} rounded text-center py-1 px-0.5 text-xs font-medium text-gray-700 min-h-[2rem] flex items-center justify-center`}>
      {dayNum}
    </div>
  )
}

export default function Brief() {
  const { sessions, baseline, anomalySignals, userProfile } = useDataStore()

  // Last 30 days of sessions
  const now = new Date()
  const thirtyDaysAgo = new Date(now)
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const thirtyDayIso = thirtyDaysAgo.toISOString().slice(0, 10)
  const sessions30d = sessions
    .filter((s) => s.date.slice(0, 10) >= thirtyDayIso)
    .sort((a, b) => a.date.localeCompare(b.date))

  const caregiverName = userProfile?.caregiverName || 'The caregiver'
  const clinicianName = userProfile?.clinicianName || ''
  const appointmentDate = userProfile?.appointmentDate || ''

  const executiveSummary = generateExecutiveSummary(sessions30d, baseline, caregiverName)
  const trendRows = getDimensionTrendRows(sessions30d, baseline)
  const confidenceNote = getDataConfidenceNote(sessions30d.length)

  // Date range label
  const firstSession = sessions.length > 0 ? sessions[0].date : null
  const dateRangeLabel =
    firstSession
      ? `${formatDate(firstSession)} – ${formatDate(now.toISOString().slice(0, 10))}`
      : 'No sessions recorded'

  // Build anomaly calendar (last 30 calendar days)
  const calendarDays = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    calendarDays.push(d)
  }

  // Map anomalySignals by date
  const signalByDate = {}
  for (const sig of anomalySignals) {
    const dateKey = sig.date ? sig.date.slice(0, 10) : null
    if (dateKey) signalByDate[dateKey] = sig
  }

  // Also check sessions for dates with data
  const sessionDates = new Set(sessions.map((s) => s.date.slice(0, 10)))

  // Padding: what day-of-week does the first cell fall on? (0=Sun)
  const firstDay = calendarDays[0].getDay()

  useEffect(() => {
    const timer = setTimeout(() => {
      window.print()
    }, 500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <div className="max-w-3xl mx-auto px-8 py-10">

        {/* Header */}
        <div className="border-b border-gray-200 pb-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Caregiver State Brief</h1>
              <p className="text-sm text-gray-600">
                <span className="font-medium">{caregiverName}</span>
              </p>
              <p className="text-sm text-gray-500 mt-1">Data range: {dateRangeLabel}</p>
            </div>
            <div className="text-right text-sm text-gray-500">
              <p>Generated: {formatDate(now.toISOString().slice(0, 10))}</p>
              {clinicianName && (
                <p className="mt-1">
                  For: <span className="font-medium text-gray-700">{clinicianName}</span>
                </p>
              )}
              {appointmentDate && (
                <p className="mt-1">
                  Appointment: <span className="font-medium text-gray-700">{formatDate(appointmentDate)}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Executive Summary */}
        <section className="mb-8">
          <h2 className="text-base font-bold text-gray-800 uppercase tracking-wide mb-3">
            Executive Summary
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
            {executiveSummary}
          </p>
        </section>

        {/* Dimension Trend Table */}
        <section className="mb-8">
          <h2 className="text-base font-bold text-gray-800 uppercase tracking-wide mb-3">
            Dimension Trends
          </h2>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-2.5 px-4 font-semibold text-gray-600">Dimension</th>
                  <th className="text-right py-2.5 px-4 font-semibold text-gray-600">7-Day Avg</th>
                  <th className="text-right py-2.5 px-4 font-semibold text-gray-600">Personal Baseline</th>
                  <th className="text-right py-2.5 px-4 font-semibold text-gray-600">Change</th>
                  <th className="text-center py-2.5 px-4 font-semibold text-gray-600">Trend</th>
                </tr>
              </thead>
              <tbody>
                {trendRows.map((row, idx) => (
                  <tr
                    key={row.dimension}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  >
                    <td className="py-2.5 px-4 font-medium text-gray-800">
                      {DIMENSION_DISPLAY_LABELS[row.dimension] || row.label}
                    </td>
                    <td className="py-2.5 px-4 text-right text-gray-700">
                      {row.sevenDayAvg > 0 ? row.sevenDayAvg.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right text-gray-700">
                      {row.baselineMean > 0 ? row.baselineMean.toFixed(2) : '—'}
                    </td>
                    <td className={`py-2.5 px-4 text-right font-medium ${
                      row.pctChange > 5
                        ? 'text-green-600'
                        : row.pctChange < -5
                        ? 'text-red-500'
                        : 'text-gray-500'
                    }`}>
                      {row.sevenDayAvg > 0 && row.baselineMean > 0
                        ? `${row.pctChange > 0 ? '+' : ''}${row.pctChange.toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <TrendArrow trend={row.trend} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Anomaly Calendar */}
        <section className="mb-8">
          <h2 className="text-base font-bold text-gray-800 uppercase tracking-wide mb-2">
            30-Day Anomaly Calendar
          </h2>
          <div className="flex gap-4 text-xs text-gray-500 mb-3">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-gray-100 border border-gray-200" /> No data
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-green-100" /> Normal
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-amber-200" /> Watch
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded bg-red-200" /> Alert
            </span>
          </div>

          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="text-center text-xs font-semibold text-gray-400 py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {/* Padding cells for first-day alignment */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`pad-${i}`} />
            ))}

            {calendarDays.map((day) => {
              const dateKey = day.toISOString().slice(0, 10)
              const sig = signalByDate[dateKey]
              const hasData = sessionDates.has(dateKey)
              const level = sig ? sig.level : hasData ? 'normal' : null
              return (
                <AnomalyCell key={dateKey} level={level} dayNum={day.getDate()} />
              )
            })}
          </div>
        </section>

        {/* Clinician Guidance Note */}
        <section className="mb-8">
          <h2 className="text-base font-bold text-gray-800 uppercase tracking-wide mb-3">
            Clinician Guidance Note
          </h2>
          <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 border border-gray-200 rounded-lg px-4 py-3">
            Note to clinician: This report summarizes prosodic (voice quality) features extracted
            from daily 90-second voice check-ins. Speech tempo, pitch variance, vocal energy, and
            pause frequency are analyzed as interoceptive-adjacent proxies for caregiver wellbeing.
            Deviations from the individual&apos;s personal baseline — not absolute clinical thresholds —
            are flagged. This data should be interpreted in clinical context and does not constitute
            a diagnosis.
          </p>
        </section>

        {/* Data Confidence Note */}
        {confidenceNote && (
          <section className="mb-8">
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
              <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <p className="text-xs text-amber-800 leading-relaxed">{confidenceNote}</p>
            </div>
          </section>
        )}

        {/* Print button — hidden in print view */}
        <div className="print:hidden flex justify-center pt-4 border-t border-gray-100">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium px-6 py-2.5 rounded-xl transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Print / Save as PDF
          </button>
        </div>
      </div>
    </div>
  )
}
