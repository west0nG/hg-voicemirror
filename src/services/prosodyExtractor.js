/**
 * Pure function DSP service for extracting prosody features from PCM audio.
 * No React.
 */

import { PitchDetector } from 'pitchy'

const FRAME_SIZE_SECONDS = 0.1 // 100ms frames
const HOP_SIZE_SECONDS = 0.05 // 50ms hop (50% overlap)
const EXPECTED_PITCH_VARIANCE_HZ = 25
const RMS_THRESHOLD_MIN = 0.001
const RMS_THRESHOLD_MAX = 0.3
const PAUSE_THRESHOLD_SECONDS = 0.3 // 300ms
const ENERGY_PEAK_MULTIPLIER = 1.3

/**
 * Slices PCM buffer into overlapping frames.
 * @param {Float32Array} pcmBuffer
 * @param {number} sampleRate
 * @returns {Float32Array[]}
 */
function sliceFrames(pcmBuffer, sampleRate) {
  const frameSize = Math.floor(sampleRate * FRAME_SIZE_SECONDS)
  const hopSize = Math.floor(sampleRate * HOP_SIZE_SECONDS)
  const frames = []

  for (let start = 0; start + frameSize <= pcmBuffer.length; start += hopSize) {
    frames.push(pcmBuffer.slice(start, start + frameSize))
  }

  return frames
}

/**
 * Computes RMS energy of a single frame.
 * @param {Float32Array} frame
 * @returns {number}
 */
function frameRms(frame) {
  let sumSq = 0
  for (let i = 0; i < frame.length; i++) {
    sumSq += frame[i] * frame[i]
  }
  return Math.sqrt(sumSq / frame.length)
}

/**
 * Computes normalized RMS energy of the full PCM buffer, clipped to [0, 1].
 * @param {Float32Array} pcmBuffer
 * @returns {number}
 */
function _computeRmsEnergy(pcmBuffer) {
  let sumSq = 0
  for (let i = 0; i < pcmBuffer.length; i++) {
    sumSq += pcmBuffer[i] * pcmBuffer[i]
  }
  const rms = Math.sqrt(sumSq / pcmBuffer.length)
  // Clip to [0.001, 0.3] then normalize to [0, 1]
  const clipped = Math.max(RMS_THRESHOLD_MIN, Math.min(RMS_THRESHOLD_MAX, rms))
  return (clipped - RMS_THRESHOLD_MIN) / (RMS_THRESHOLD_MAX - RMS_THRESHOLD_MIN)
}

/**
 * Computes pitch variance (std dev of F0) using pitchy across frames.
 * Only uses voiced frames (where pitch confidence is adequate).
 * @param {Float32Array[]} frames
 * @param {number} sampleRate
 * @returns {number}
 */
function _computePitchVariance(frames, sampleRate) {
  if (frames.length === 0) return 0

  const frameSize = frames[0].length
  const detector = PitchDetector.forFloat32Array(frameSize)
  const voicedF0s = []

  for (const frame of frames) {
    const [pitch, clarity] = detector.findPitch(frame, sampleRate)
    // Only include frames with reasonable pitch (voiced, in human speech range)
    if (clarity > 0.8 && pitch >= 60 && pitch <= 500) {
      voicedF0s.push(pitch)
    }
  }

  if (voicedF0s.length < 2) return 0

  const mean = voicedF0s.reduce((a, b) => a + b, 0) / voicedF0s.length
  const variance = voicedF0s.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / voicedF0s.length
  return Math.sqrt(variance)
}

/**
 * Estimates speech tempo via energy envelope onset detection.
 * Counts peaks where frame RMS > mean RMS * 1.3, divides by duration seconds.
 * @param {Float32Array[]} frames
 * @param {number} sampleRate
 * @returns {number} syllables per second (approximate)
 */
function _computeSpeechTempo(frames, sampleRate) {
  if (frames.length === 0) return 0

  const rmsValues = frames.map(frameRms)
  const meanRms = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length
  const threshold = meanRms * ENERGY_PEAK_MULTIPLIER

  let peakCount = 0
  let inPeak = false

  for (let i = 0; i < rmsValues.length; i++) {
    if (rmsValues[i] > threshold) {
      if (!inPeak) {
        peakCount++
        inPeak = true
      }
    } else {
      inPeak = false
    }
  }

  const hopSeconds = HOP_SIZE_SECONDS
  const durationSeconds = frames.length * hopSeconds
  if (durationSeconds === 0) return 0

  return peakCount / durationSeconds
}

/**
 * Counts pauses (sub-threshold runs >= 300ms) per minute of audio.
 * @param {Float32Array[]} frames
 * @param {number} sampleRate
 * @returns {number} pauses per minute
 */
function _computePauseFrequency(frames, sampleRate) {
  if (frames.length === 0) return 0

  const rmsValues = frames.map(frameRms)
  const meanRms = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length
  const silenceThreshold = meanRms * 0.5 // below 50% mean RMS = potential pause

  const hopSeconds = HOP_SIZE_SECONDS
  const pauseMinFrames = Math.ceil(PAUSE_THRESHOLD_SECONDS / hopSeconds)

  let pauseCount = 0
  let silentFrameRun = 0

  for (let i = 0; i < rmsValues.length; i++) {
    if (rmsValues[i] < silenceThreshold) {
      silentFrameRun++
    } else {
      if (silentFrameRun >= pauseMinFrames) {
        pauseCount++
      }
      silentFrameRun = 0
    }
  }
  // Catch trailing silence
  if (silentFrameRun >= pauseMinFrames) pauseCount++

  const totalSeconds = frames.length * hopSeconds
  const totalMinutes = totalSeconds / 60
  if (totalMinutes === 0) return 0

  return pauseCount / totalMinutes
}

/**
 * Computes a monotone index from pitch variance.
 * Returns 1 - (pitchVariance / EXPECTED_VARIANCE) clamped to [0, 1].
 * Higher = more monotone.
 * @param {number} pitchVariance
 * @returns {number}
 */
function _computeMonotoneIndex(pitchVariance) {
  const raw = 1 - pitchVariance / EXPECTED_PITCH_VARIANCE_HZ
  return Math.max(0, Math.min(1, raw))
}

/**
 * Extracts prosody features from a full session PCM buffer.
 * @param {Float32Array} pcmBuffer - full session PCM
 * @param {number} sampleRate
 * @param {{ date: string, promptId: string }} meta
 * @returns {import('./baselineModel.js').ProsodyRecord}
 */
export function extractProsody(pcmBuffer, sampleRate, meta) {
  const durationSeconds = pcmBuffer.length / sampleRate

  // Determine if signal quality is too low to be useful
  const rawRms = Math.sqrt(
    pcmBuffer.reduce((acc, v) => acc + v * v, 0) / pcmBuffer.length
  )
  const lowSignal = rawRms < RMS_THRESHOLD_MIN || durationSeconds < 5

  const frames = sliceFrames(pcmBuffer, sampleRate)

  const pitchVariance = _computePitchVariance(frames, sampleRate)
  const vocalEnergy = _computeRmsEnergy(pcmBuffer)
  const speechTempo = _computeSpeechTempo(frames, sampleRate)
  const pauseFrequency = _computePauseFrequency(frames, sampleRate)
  const monotoneIndex = _computeMonotoneIndex(pitchVariance)

  return {
    date: meta.date,
    promptId: meta.promptId,
    speechTempo,
    pitchVariance,
    vocalEnergy,
    monotoneIndex,
    pauseFrequency,
    durationSeconds,
    lowSignal,
  }
}
