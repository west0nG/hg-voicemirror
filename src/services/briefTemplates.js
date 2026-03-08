/**
 * Rule-based text generation for clinician briefs and dashboard summaries.
 * No React. No LLM calls.
 */

import { computeLinearSlope } from './baselineModel.js'

const DIMENSION_LABELS = {
  speechTempo: 'speech tempo',
  pitchVariance: 'pitch variety',
  vocalEnergy: 'vocal energy',
  monotoneIndex: 'monotone quality',
  pauseFrequency: 'pause frequency',
}

const MIN_SESSIONS_FOR_CONFIDENCE = 14

/**
 * Returns a pre-authored tooltip sentence interpreting an anomaly signal.
 * @param {import('./baselineModel.js').AnomalySignal} signal
 * @returns {string}
 */
export function interpretSession(signal) {
  if (signal.level === 'low_quality') {
    return 'Recording quality was too low to analyze — background noise or microphone issues may have occurred.'
  }

  if (signal.level === 'normal') {
    return 'Voice patterns today were within your typical range — nothing notable to flag.'
  }

  // Find which dimensions deviated most
  const zScores = signal.zScores
  const sorted = Object.entries(zScores).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  const topDim = sorted[0]
  const secondDim = sorted[1]

  const topLabel = DIMENSION_LABELS[topDim[0]] || topDim[0]
  const topDirection = topDim[1] > 0 ? 'higher' : 'lower'

  if (signal.level === 'watch') {
    return `Your ${topLabel} was noticeably ${topDirection} than your usual pattern today — worth keeping an eye on.`
  }

  // alert level
  if (secondDim && Math.abs(secondDim[1]) >= 1.5) {
    const secondLabel = DIMENSION_LABELS[secondDim[0]] || secondDim[0]
    const secondDirection = secondDim[1] > 0 ? 'higher' : 'lower'
    return `Your ${topLabel} was significantly ${topDirection} and ${secondLabel} was ${secondDirection} than your baseline — this pattern may be worth discussing with your care team.`
  }

  return `Your ${topLabel} was significantly ${topDirection} than your baseline today — this may reflect heightened stress or fatigue.`
}

/**
 * Generates a 2–3 sentence executive summary of vocal trends over the past 30 days.
 * @param {import('./baselineModel.js').ProsodyRecord[]} sessions30d - sessions from last 30 days, ascending
 * @param {import('./baselineModel.js').BaselineProfile | null} baseline
 * @param {string} caregiverName
 * @returns {string}
 */
export function generateExecutiveSummary(sessions30d, baseline, caregiverName) {
  const name = caregiverName || 'This caregiver'

  if (sessions30d.length < 3) {
    return `${name} has fewer than 3 recordings in the past 30 days. More sessions are needed to identify meaningful vocal trends.`
  }

  if (!baseline) {
    return `${name} has ${sessions30d.length} recordings in the past 30 days, but a baseline profile has not yet been established. At least 7 sessions are required.`
  }

  const validSessions = sessions30d.filter((s) => !s.lowSignal)
  if (validSessions.length < 3) {
    return `${name} has ${sessions30d.length} recordings in the past 30 days, but most had low signal quality. Better recording conditions are needed for accurate analysis.`
  }

  // Compute slopes for all dimensions
  const slopeEntries = Object.keys(DIMENSION_LABELS).map((dim) => {
    const values = validSessions.map((s) => s[dim])
    const slope = computeLinearSlope(values)
    // Compute how much of a deviation from baseline
    const baselineMean = baseline.mean[dim]
    const baselineStd = baseline.std[dim]
    const recentMean = values.reduce((a, b) => a + b, 0) / values.length
    const zDeviation = baselineStd > 0 ? Math.abs((recentMean - baselineMean) / baselineStd) : 0
    return { dim, slope, zDeviation, recentMean, baselineMean }
  })

  // Sort by deviation magnitude descending, pick top 2
  slopeEntries.sort((a, b) => b.zDeviation - a.zDeviation)
  const top = slopeEntries.slice(0, 2)

  const slopeWord = (slope) => {
    if (slope > 0.001) return 'increasing'
    if (slope < -0.001) return 'decreasing'
    return 'stable'
  }

  const comparisonWord = (recent, baseline) => {
    if (recent > baseline * 1.1) return 'above'
    if (recent < baseline * 0.9) return 'below'
    return 'near'
  }

  const dim1 = top[0]
  const label1 = DIMENSION_LABELS[dim1.dim]
  const trend1 = slopeWord(dim1.slope)
  const comp1 = comparisonWord(dim1.recentMean, dim1.baselineMean)

  let summary = `Over the past 30 days, ${name}'s ${label1} has been ${trend1} and is currently ${comp1} their personal baseline.`

  if (top.length > 1 && top[1].zDeviation > 0.5) {
    const dim2 = top[1]
    const label2 = DIMENSION_LABELS[dim2.dim]
    const trend2 = slopeWord(dim2.slope)
    summary += ` Their ${label2} is also ${trend2}, which may reflect recent caregiving demands.`
  }

  const sessionWord = sessions30d.length === 1 ? 'session' : 'sessions'
  summary += ` Analysis is based on ${sessions30d.length} ${sessionWord} this month.`

  return summary
}

/**
 * Returns trend row data for each of the 5 prosody dimensions.
 * @param {import('./baselineModel.js').ProsodyRecord[]} sessions30d - ascending
 * @param {import('./baselineModel.js').BaselineProfile | null} baseline
 * @returns {Array<{ dimension: string, label: string, sevenDayAvg: number, baselineMean: number, pctChange: number, trend: 'up'|'flat'|'down' }>}
 */
export function getDimensionTrendRows(sessions30d, baseline) {
  const dimensions = Object.keys(DIMENSION_LABELS)
  const validSessions = sessions30d.filter((s) => !s.lowSignal)

  // Get sessions from last 7 days
  const now = new Date()
  const sevenDaysAgo = new Date(now)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  const sevenDayIso = sevenDaysAgo.toISOString().slice(0, 10)
  const recent7 = validSessions.filter((s) => s.date.slice(0, 10) >= sevenDayIso)

  return dimensions.map((dim) => {
    const label = DIMENSION_LABELS[dim]

    const sevenDayValues = recent7.map((s) => s[dim])
    const sevenDayAvg =
      sevenDayValues.length > 0
        ? sevenDayValues.reduce((a, b) => a + b, 0) / sevenDayValues.length
        : 0

    const baselineMean = baseline ? baseline.mean[dim] : 0

    const pctChange =
      baselineMean !== 0 ? ((sevenDayAvg - baselineMean) / baselineMean) * 100 : 0

    const allValues = validSessions.map((s) => s[dim])
    const slope = computeLinearSlope(allValues)

    let trend
    if (slope > 0.001) {
      trend = 'up'
    } else if (slope < -0.001) {
      trend = 'down'
    } else {
      trend = 'flat'
    }

    return {
      dimension: dim,
      label,
      sevenDayAvg,
      baselineMean,
      pctChange,
      trend,
    }
  })
}

/**
 * Returns an advisory note about data confidence if session count is low.
 * @param {number} sessionCount
 * @returns {string | null}
 */
export function getDataConfidenceNote(sessionCount) {
  if (sessionCount >= MIN_SESSIONS_FOR_CONFIDENCE) {
    return null
  }

  if (sessionCount === 0) {
    return 'No sessions recorded yet. Complete your first voice check-in to get started.'
  }

  const remaining = MIN_SESSIONS_FOR_CONFIDENCE - sessionCount
  if (sessionCount < 7) {
    return `Only ${sessionCount} session${sessionCount === 1 ? '' : 's'} recorded so far. A minimum of 7 sessions is needed to establish a personal baseline — ${remaining} more needed.`
  }

  return `${sessionCount} sessions recorded. ${remaining} more session${remaining === 1 ? '' : 's'} will complete your baseline window for higher-confidence trend analysis.`
}
