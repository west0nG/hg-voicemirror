/**
 * LocalStorage CRUD wrapper. All reads/writes are synchronous.
 */

import { v4 as uuidv4 } from 'uuid'
import { computeBaseline } from './baselineModel.js'

const KEYS = {
  DEVICE_ID: 'vm_device_id',
  SESSIONS: 'vm_sessions',
  USER_PROFILE: 'vm_user_profile',
  BASELINE: 'vm_baseline',
}

/**
 * @typedef {Object} UserProfile
 * @property {string} deviceId
 * @property {string} caregiverName
 * @property {string} careRecipientCondition
 * @property {string | null} clinicianName
 * @property {string | null} appointmentDate
 * @property {boolean} onboardingComplete
 * @property {string | null} firstSessionDate
 */

/**
 * @typedef {Object} DashboardData
 * @property {import('./baselineModel.js').ProsodyRecord[]} sessions
 * @property {import('./baselineModel.js').AnomalySignal[]} anomalySignals
 * @property {import('./baselineModel.js').BaselineProfile | null} baseline
 * @property {string[]} gapMap
 * @property {number} streak
 */

/**
 * Reads and parses a JSON array from localStorage, returning [] on failure.
 * @param {string} key
 * @returns {any[]}
 */
function readJsonArray(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Reads and parses a JSON object from localStorage, returning null on failure.
 * @param {string} key
 * @returns {Object | null}
 */
function readJsonObject(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/**
 * Loads all sessions from localStorage, sorted ascending by date.
 * @returns {import('./baselineModel.js').ProsodyRecord[]}
 */
export function loadSessions() {
  const sessions = readJsonArray(KEYS.SESSIONS)
  return sessions.sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Appends a session record to localStorage and updates the stored baseline.
 * @param {import('./baselineModel.js').ProsodyRecord} record
 */
export function saveSession(record) {
  const sessions = loadSessions()
  sessions.push(record)
  // Sort ascending so baseline uses correct ordering
  sessions.sort((a, b) => a.date.localeCompare(b.date))
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions))

  // Recompute and persist baseline
  const baseline = computeBaseline(sessions)
  if (baseline) {
    localStorage.setItem(KEYS.BASELINE, JSON.stringify(baseline))
  }
}

/**
 * Loads the stored baseline profile.
 * @returns {import('./baselineModel.js').BaselineProfile | null}
 */
export function loadBaseline() {
  return readJsonObject(KEYS.BASELINE)
}

/**
 * Loads the user profile from localStorage, creating defaults on first call.
 * @returns {UserProfile}
 */
export function loadUserProfile() {
  const stored = readJsonObject(KEYS.USER_PROFILE)
  if (stored) return stored

  // First call: generate device ID and initialize defaults
  let deviceId = localStorage.getItem(KEYS.DEVICE_ID)
  if (!deviceId) {
    deviceId = uuidv4()
    localStorage.setItem(KEYS.DEVICE_ID, deviceId)
  }

  const defaultProfile = {
    deviceId,
    caregiverName: '',
    careRecipientCondition: '',
    clinicianName: null,
    appointmentDate: null,
    onboardingComplete: false,
    firstSessionDate: null,
  }

  localStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(defaultProfile))
  return defaultProfile
}

/**
 * Persists a user profile to localStorage.
 * @param {UserProfile} profile
 */
export function saveUserProfile(profile) {
  localStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(profile))
}

/**
 * Enumerates calendar dates from the first session date to today.
 * Returns ISO-8601 date strings for days with no session record.
 * @param {import('./baselineModel.js').ProsodyRecord[]} sessions - sorted ascending
 * @returns {string[]}
 */
export function computeGapMap(sessions) {
  if (sessions.length === 0) return []

  const sessionDates = new Set(sessions.map((s) => s.date.slice(0, 10)))

  const firstDate = new Date(sessions[0].date.slice(0, 10))
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const gaps = []
  const cursor = new Date(firstDate)

  while (cursor <= today) {
    const iso = cursor.toISOString().slice(0, 10)
    if (!sessionDates.has(iso)) {
      gaps.push(iso)
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  return gaps
}

/**
 * Counts consecutive days ending today that have at least one session record.
 * @param {import('./baselineModel.js').ProsodyRecord[]} sessions - sorted ascending
 * @returns {number}
 */
export function computeStreak(sessions) {
  if (sessions.length === 0) return 0

  const sessionDates = new Set(sessions.map((s) => s.date.slice(0, 10)))

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let streak = 0
  const cursor = new Date(today)

  while (true) {
    const iso = cursor.toISOString().slice(0, 10)
    if (sessionDates.has(iso)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}
