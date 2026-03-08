import { getDimensionTrendRows } from '../services/briefTemplates.js'

export default function TrendSummary({ sessions, baseline }) {
  if (!baseline || sessions.length < 7) return null

  // Use the last 7 sessions (ascending order expected from dataStore)
  const last7 = sessions.slice(-7)

  const rows = getDimensionTrendRows(last7, baseline)

  const energyRow = rows.find((r) => r.dimension === 'vocalEnergy')
  const tempoRow = rows.find((r) => r.dimension === 'speechTempo')

  if (!energyRow || !tempoRow) return null

  const anyWatchOrAlert = last7.some((s) => {
    // sessions don't carry level directly; check via recent values vs baseline
    // We use a simple heuristic: rely on the trend rows' pctChange
    return false // anomaly detection is done at a higher level; defer to trend text only
  })

  // Check anomaly signals if available — TrendSummary only receives sessions + baseline
  // so we derive from pctChange as a proxy (>15% deviation = notable)
  const energyDown = energyRow.trend === 'down'
  const tempoDown = tempoRow.trend === 'down'
  const energyUp = energyRow.trend === 'up'
  const tempoUp = tempoRow.trend === 'up'
  const energyDeviated = Math.abs(energyRow.pctChange) > 10
  const tempoDeviated = Math.abs(tempoRow.pctChange) > 10

  let message

  if (energyDown && tempoDown && (energyDeviated || tempoDeviated)) {
    message =
      'Over the last 7 days, your vocal energy and speech pace have been declining relative to your baseline.'
  } else if (energyUp && tempoUp) {
    message =
      'Your vocal patterns over the last 7 days are improving relative to your baseline.'
  } else {
    message = 'Your vocal patterns this week are within your normal range.'
  }

  return (
    <p className="text-sm text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-4 py-2 mb-3">
      {message}
    </p>
  )
}
