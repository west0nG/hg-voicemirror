import { useState, useRef, useCallback, useEffect } from 'react';
import { createRecorder } from '../services/audioRecorder';

export function useRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState(null);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);

  const clearElapsedInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setElapsed(0);

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Microphone permission denied.'
          : `Microphone error: ${err.message}`;
      setError(msg);
      return;
    }

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();

    streamRef.current = stream;
    audioContextRef.current = audioContext;

    const recorder = createRecorder(stream, audioContext.sampleRate);
    recorderRef.current = recorder;

    recorder.start();

    startTimeRef.current = Date.now();
    setIsRecording(true);

    intervalRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 100);
  }, []);

  const stop = useCallback(async () => {
    clearElapsedInterval();

    let result = null;
    if (recorderRef.current) {
      result = await recorderRef.current.stop();
      recorderRef.current = null;
    }

    cleanupStream();
    setIsRecording(false);

    return result;
  }, [clearElapsedInterval, cleanupStream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearElapsedInterval();
      cleanupStream();
    };
  }, [clearElapsedInterval, cleanupStream]);

  return { start, stop, isRecording, elapsed, error };
}
