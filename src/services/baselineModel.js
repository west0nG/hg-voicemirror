/**
 * Pure statistical functions for baseline computation and anomaly detection.
 * No React, no localStorage.
 */

/**
 * @typedef {Object} ProsodyRecord
 * @property {string} date - ISO-8601 date string
 * @property {string} promptId
 * @property {number} speechTempo - syllables per second
 * @property {number} pitchVariance - std dev of F0 (Hz)
 * @property {number} vocalEnergy - normalized RMS 0-1
 * @property {number} monotoneIndex - 0-1, higher = more monotone
 * @property {number} pauseFrequency - pauses >300ms per minute
 * @property {number} durationSeconds
 * @property {boolean} lowSignal
 */

/**
 * @typedef {Object} BaselineProfile
 * @property {number} sessionCount
 * @property {string} updatedAt
 * @property {{ speechTempo: number, pitchVariance: number, vocalEnergy: number, monotoneIndex: number, pauseFrequency: number }} mean
 * @property {{ speechTempo: number, pitchVariance: number, vocalEnergy: number, monotoneIndex: number, pauseFrequency: number }} std
 */

/**
 * @typedef {Object} AnomalySignal
 * @property {string} date
 * @property {{ speechTempo: number, pitchVariance: number, vocalEnergy: number, monotoneIndex: number, pauseFrequency: number }} zScores
 * @property {number} maxZ
 * @property {'normal' | 'watch' | 'alert' | 'low_quality'} level
 */

const DIMENSIONS = ['speechTempo', 'pitchVariance', 'vocalEnergy', 'monotoneIndex', 'pauseFrequency']
const MIN_SESSIONS_FOR_BASELINE = 7
const BASELINE_WINDOW = 14

/**
 * Computes mean of an array of numbers.
 * @param {number[]} values
 * @returns {number}
 */
function mean(values) {
  if (values.length === 0) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

/**
 * Computes standard deviation of an array of numbers.
 * @param {number[]} values
 * @param {number} meanVal
 * @returns {number}
 */
function stdDev(values, meanVal) {
  if (values.length < 2) return 1 // avoid division by zero; return 1 so z-scores stay near 0
  const variance = values.reduce((acc, v) => acc + Math.pow(v - meanVal, 2), 0) / values.length
  return Math.sqrt(variance) || 1
}

/**
 * Computes a baseline profile from the most recent 14 non-low-signal sessions.
 * Returns null if fewer than 7 valid sessions exist.
 * @param {ProsodyRecord[]} sessions - sorted ascending by date
 * @returns {BaselineProfile | null}
 */
export function computeBaseline(sessions) {
  const validSessions = sessions
    .filter((s) => !s.lowSignal)
    .slice(-BASELINE_WINDOW)

  if (validSessions.length < MIN_SESSIONS_FOR_BASELINE) {
    return null
  }

  const meanObj = {}
  const stdObj = {}

  for (const dim of DIMENSIONS) {
    const values = validSessions.map((s) => s[dim])
    const m = mean(values)
    meanObj[dim] = m
    stdObj[dim] = stdDev(values, m)
  }

  return {
    sessionCount: validSessions.length,
    updatedAt: new Date().toISOString(),
    mean: meanObj,
    std: stdObj,
  }
}

/**
 * Computes anomaly signals for each session relative to a baseline.
 * @param {ProsodyRecord[]} sessions
 * @param {BaselineProfile | null} baseline
 * @returns {AnomalySignal[]}
 */
export function computeAnomalySignals(sessions, baseline) {
  return sessions.map((session) => {
    if (session.lowSignal) {
      return {
        date: session.date,
        zScores: { speechTempo: 0, pitchVariance: 0, vocalEnergy: 0, monotoneIndex: 0, pauseFrequency: 0 },
        maxZ: 0,
        level: 'low_quality',
      }
    }

    if (!baseline) {
      return {
        date: session.date,
        zScores: { speechTempo: 0, pitchVariance: 0, vocalEnergy: 0, monotoneIndex: 0, pauseFrequency: 0 },
        maxZ: 0,
        level: 'normal',
      }
    }

    const zScores = {}
    let maxZ = 0

    for (const dim of DIMENSIONS) {
      const z = (session[dim] - baseline.mean[dim]) / baseline.std[dim]
      zScores[dim] = z
      if (Math.abs(z) > maxZ) maxZ = Math.abs(z)
    }

    let level
    if (maxZ >= 2.5) {
      level = 'alert'
    } else if (maxZ >= 1.5) {
      level = 'watch'
    } else {
      level = 'normal'
    }

    return {
      date: session.date,
      zScores,
      maxZ,
      level,
    }
  })
}

/**
 * Computes a simple least-squares linear slope over an array of numbers.
 * Returns 0 if fewer than 2 values are provided.
 * @param {number[]} values
 * @returns {number}
 */
export function computeLinearSlope(values) {
  const n = values.length
  if (n < 2) return 0

  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumXX = 0

  for (let i = 0; i < n; i++) {
    sumX += i
    sumY += values[i]
    sumXY += i * values[i]
    sumXX += i * i
  }

  const denom = n * sumXX - sumX * sumX
  if (denom === 0) return 0

  return (n * sumXY - sumX * sumY) / denom
}
