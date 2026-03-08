/**
 * Browser Web Audio API wrapper for recording PCM audio.
 * This file only works in a browser context — it uses browser globals (AudioContext, AnalyserNode).
 */

/**
 * Creates a recorder attached to a MediaStream.
 * @param {MediaStream} stream
 * @param {number} sampleRate - AudioContext sample rate
 * @returns {{ start: Function, stop: Function }}
 */
export function createRecorder(stream, sampleRate) {
  const audioContext = new AudioContext({ sampleRate })
  const source = audioContext.createMediaStreamSource(stream)

  const analyser = audioContext.createAnalyser()
  analyser.fftSize = 2048
  analyser.smoothingTimeConstant = 0

  source.connect(analyser)

  const frameSize = analyser.fftSize
  const collectedFrames = []
  let intervalId = null

  function start() {
    if (intervalId !== null) return // already running

    collectedFrames.length = 0

    intervalId = setInterval(() => {
      const frame = new Float32Array(frameSize)
      analyser.getFloatTimeDomainData(frame)
      collectedFrames.push(frame.slice()) // copy to avoid overwrite
    }, 50)
  }

  function stop() {
    if (intervalId !== null) {
      clearInterval(intervalId)
      intervalId = null
    }

    // Concatenate all collected frames into a single Float32Array
    const totalLength = collectedFrames.reduce((acc, f) => acc + f.length, 0)
    const pcmBuffer = new Float32Array(totalLength)
    let offset = 0
    for (const frame of collectedFrames) {
      pcmBuffer.set(frame, offset)
      offset += frame.length
    }

    // Disconnect and close audio context
    source.disconnect()
    audioContext.close()

    return { pcmBuffer, sampleRate: audioContext.sampleRate }
  }

  return { start, stop }
}
