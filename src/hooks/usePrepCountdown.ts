import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playCountdownBeep,
  playGoBeep,
  speakFr,
  stopSpeech,
  unlockAudio,
} from '../services/audio';
import { triggerHaptic } from '../services/native';

export type PrepPhase = 'idle' | 'counting' | 'go';

interface PrepState {
  phase: PrepPhase;
  secondsLeft: number;
  totalSeconds: number;
  bumpSeq: number;
}

export interface UsePrepCountdownOptions {
  /** Whether this step/session should start with a get-ready countdown */
  enabled: boolean;
  /** Unique key per launch/step (e.g. step.id or cardio reset counter) */
  triggerKey: string;
  /** Configured countdown duration in seconds (3, 5, or 10) */
  durationSec: number;
  /** Pause countdown when player is paused or a guide modal is open */
  paused: boolean;
  /** Disable countdown when session is finished */
  finished: boolean;
  /** Web Audio beeps setting */
  beepsEnabled: boolean;
  /** French voice coach setting */
  voiceEnabled: boolean;
  /** Movement or session name announced as "Préparez-vous : <name>" */
  announceName?: string;
  /** SoundEngine music ducking callback */
  duckMusic: (durationMs?: number) => void;
}

export interface PrepCountdownController {
  phase: PrepPhase;
  /** True while counting down (main exercise/cardio chrono must wait) */
  isCounting: boolean;
  /** True during the brief "GO !" flash right as the exercise starts */
  isGoFlash: boolean;
  /** True when the PrepCountdown UI should be rendered */
  isVisible: boolean;
  secondsLeft: number;
  totalSeconds: number;
  add3s: () => void;
  skip: () => void;
}

const GO_FLASH_MS = 680;
const MAX_PREP_SEC = 30;

export function usePrepCountdown({
  enabled,
  triggerKey,
  durationSec,
  paused,
  finished,
  beepsEnabled,
  voiceEnabled,
  announceName,
  duckMusic,
}: UsePrepCountdownOptions): PrepCountdownController {
  const safeDuration = Math.max(1, Math.min(MAX_PREP_SEC, Math.round(durationSec || 3)));

  const [prep, setPrep] = useState<PrepState>(() =>
    enabled && !finished
      ? { phase: 'counting', secondsLeft: safeDuration, totalSeconds: safeDuration, bumpSeq: 0 }
      : { phase: 'idle', secondsLeft: 0, totalSeconds: 0, bumpSeq: 0 },
  );

  // Synchronously reset prep state when triggerKey changes (prevents 1-frame flash of active timer)
  const [prevTriggerKey, setPrevTriggerKey] = useState(triggerKey);
  if (triggerKey !== prevTriggerKey) {
    setPrevTriggerKey(triggerKey);
    if (enabled && !finished) {
      setPrep({
        phase: 'counting',
        secondsLeft: safeDuration,
        totalSeconds: safeDuration,
        bumpSeq: 0,
      });
    } else {
      setPrep({ phase: 'idle', secondsLeft: 0, totalSeconds: 0, bumpSeq: 0 });
    }
  }

  if (finished && prep.phase !== 'idle') {
    setPrep({ phase: 'idle', secondsLeft: 0, totalSeconds: 0, bumpSeq: 0 });
  }

  const announcedKeyRef = useRef<string | null>(null);
  const lastBeepCueRef = useRef<string | null>(null);
  const lastGoKeyRef = useRef<string | null>(null);

  // 1. 3-2-1 Web Audio beeps + haptics + music ducking (runs before voice effect so longer speech duck wins at t=0)
  useEffect(() => {
    if (!enabled || finished || paused || prep.phase !== 'counting') return;
    if (prep.secondsLeft <= 0 || prep.secondsLeft > 3) return;

    const cueKey = `${triggerKey}:${prep.bumpSeq}:${prep.secondsLeft}`;
    if (lastBeepCueRef.current === cueKey) return;
    lastBeepCueRef.current = cueKey;

    unlockAudio();
    if (beepsEnabled) {
      playCountdownBeep(false);
    }
    if (beepsEnabled || voiceEnabled) {
      duckMusic(1100);
    }
    triggerHaptic('light');
  }, [
    beepsEnabled,
    duckMusic,
    enabled,
    finished,
    paused,
    prep.bumpSeq,
    prep.phase,
    prep.secondsLeft,
    triggerKey,
    voiceEnabled,
  ]);

  // 2. French voice coach announcement once per prep triggerKey
  useEffect(() => {
    if (!enabled || finished || prep.phase !== 'counting') return;
    if (announcedKeyRef.current === triggerKey) return;
    announcedKeyRef.current = triggerKey;

    unlockAudio();
    if (voiceEnabled && announceName) {
      duckMusic(2200);
      speakFr(`Préparez-vous : ${announceName}`);
    } else if (safeDuration > 3) {
      // Subtle haptic acknowledgment on launch when countdown starts above 3s
      triggerHaptic('light');
    }
  }, [announceName, duckMusic, enabled, finished, prep.phase, safeDuration, triggerKey, voiceEnabled]);

  // 3. 1-second countdown interval
  useEffect(() => {
    if (prep.phase !== 'counting' || paused || finished) return;
    const id = window.setInterval(() => {
      setPrep((prev) => {
        if (prev.phase !== 'counting') return prev;
        const next = prev.secondsLeft - 1;
        if (next <= 0) {
          return { ...prev, phase: 'go', secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: next };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished, paused, prep.phase]);

  // 4. Distinct "GO !" audio + haptic cue & brief flash auto-dismiss
  useEffect(() => {
    if (prep.phase !== 'go' || finished) return;

    if (lastGoKeyRef.current !== triggerKey) {
      lastGoKeyRef.current = triggerKey;
      unlockAudio();
      if (beepsEnabled) {
        playGoBeep();
      }
      if (beepsEnabled || voiceEnabled) {
        duckMusic(1050);
      }
      triggerHaptic('medium');
    }

    const id = window.setTimeout(() => {
      setPrep((prev) => (prev.phase === 'go' ? { ...prev, phase: 'idle' } : prev));
    }, GO_FLASH_MS);

    return () => window.clearTimeout(id);
  }, [beepsEnabled, duckMusic, finished, prep.phase, triggerKey, voiceEnabled]);

  const add3s = useCallback(() => {
    unlockAudio();
    triggerHaptic('light');
    setPrep((prev) => {
      if (prev.phase !== 'counting') return prev;
      const nextSec = Math.min(MAX_PREP_SEC, prev.secondsLeft + 3);
      const nextTotal = Math.min(MAX_PREP_SEC, Math.max(prev.totalSeconds + 3, nextSec));
      return {
        ...prev,
        secondsLeft: nextSec,
        totalSeconds: nextTotal,
        bumpSeq: prev.bumpSeq + 1,
      };
    });
  }, []);

  const skip = useCallback(() => {
    unlockAudio();
    stopSpeech();
    setPrep((prev) => {
      if (prev.phase !== 'counting') return prev;
      return { ...prev, phase: 'go', secondsLeft: 0 };
    });
  }, []);

  return {
    phase: prep.phase,
    isCounting: prep.phase === 'counting',
    isGoFlash: prep.phase === 'go',
    isVisible: prep.phase === 'counting' || prep.phase === 'go',
    secondsLeft: prep.secondsLeft,
    totalSeconds: prep.totalSeconds,
    add3s,
    skip,
  };
}
