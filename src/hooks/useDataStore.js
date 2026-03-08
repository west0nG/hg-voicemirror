import { useState, useEffect, useCallback } from 'react';
import {
  loadSessions,
  saveSession,
  loadBaseline,
  loadUserProfile,
  saveUserProfile,
  computeGapMap,
  computeStreak,
} from '../services/dataStore';
import { computeAnomalySignals } from '../services/baselineModel';

export function useDataStore() {
  const [sessions, setSessions] = useState(() => loadSessions());
  const [baseline, setBaseline] = useState(() => loadBaseline());
  const [userProfile, setUserProfile] = useState(() => loadUserProfile());
  const [anomalySignals, setAnomalySignals] = useState([]);
  const [gapMap, setGapMap] = useState({});
  const [streak, setStreak] = useState(0);

  // Recompute derived state whenever sessions or baseline change
  useEffect(() => {
    setAnomalySignals(computeAnomalySignals(sessions, baseline));
    setGapMap(computeGapMap(sessions));
    setStreak(computeStreak(sessions));
  }, [sessions, baseline]);

  const reloadAll = useCallback(() => {
    const updatedSessions = loadSessions();
    const updatedBaseline = loadBaseline();
    setSessions(updatedSessions);
    setBaseline(updatedBaseline);
    setUserProfile(loadUserProfile());
  }, []);

  const addSession = useCallback(
    (record) => {
      saveSession(record);
      reloadAll();
    },
    [reloadAll]
  );

  const updateUserProfile = useCallback((profile) => {
    saveUserProfile(profile);
    setUserProfile(loadUserProfile());
  }, []);

  return {
    sessions,
    baseline,
    anomalySignals,
    gapMap,
    streak,
    userProfile,
    addSession,
    updateUserProfile,
  };
}
