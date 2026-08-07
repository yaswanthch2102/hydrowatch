import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "hydrowatch_tank_clean_state";
const HIGH_SCORE_THRESHOLD = 70;
const SPIKE_TRIGGER_COUNT = 10;
// If score stays >= HIGH_SCORE_THRESHOLD for this many consecutive readings, trigger
const CONSTANT_HIGH_READINGS = 5;

interface TankCleanState {
  spikeCount: number;
  consecutiveHighCount: number;
  cleaningRecommended: boolean;
  lastResetTime: number | null;
}

function loadState(): TankCleanState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as TankCleanState;
  } catch {
    // ignore
  }
  return {
    spikeCount: 0,
    consecutiveHighCount: 0,
    cleaningRecommended: false,
    lastResetTime: null,
  };
}

function saveState(state: TankCleanState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useTankCleanState(currentScore: number) {
  const [state, setState] = useState<TankCleanState>(loadState);
  const prevScoreRef = useRef<number | null>(null);

  useEffect(() => {
    if (currentScore === 0) return;

    setState((prev) => {
      const prevScore = prevScoreRef.current;
      prevScoreRef.current = currentScore;

      // Already recommended -- no need to keep counting
      if (prev.cleaningRecommended) return prev;

      // Detect spike: previous was below threshold, now at or above
      const wasBelowThreshold =
        prevScore === null || prevScore < HIGH_SCORE_THRESHOLD;
      const isNowHigh = currentScore >= HIGH_SCORE_THRESHOLD;
      const newSpike = wasBelowThreshold && isNowHigh;

      const newSpikeCount = newSpike ? prev.spikeCount + 1 : prev.spikeCount;

      // Consecutive high tracking
      const newConsecutiveHigh = isNowHigh ? prev.consecutiveHighCount + 1 : 0;

      // Trigger conditions
      const triggered =
        newSpikeCount >= SPIKE_TRIGGER_COUNT ||
        newConsecutiveHigh >= CONSTANT_HIGH_READINGS;

      const next: TankCleanState = {
        ...prev,
        spikeCount: newSpikeCount,
        consecutiveHighCount: newConsecutiveHigh,
        cleaningRecommended: triggered,
      };

      saveState(next);
      return next;
    });
  }, [currentScore]);

  const resetCleaning = useCallback(() => {
    const next: TankCleanState = {
      spikeCount: 0,
      consecutiveHighCount: 0,
      cleaningRecommended: false,
      lastResetTime: Date.now(),
    };
    saveState(next);
    setState(next);
    prevScoreRef.current = null;
  }, []);

  return {
    cleaningRecommended: state.cleaningRecommended,
    spikeCount: state.spikeCount,
    lastResetTime: state.lastResetTime,
    resetCleaning,
  };
}
