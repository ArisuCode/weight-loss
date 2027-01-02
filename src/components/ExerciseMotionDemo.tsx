import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Play } from 'lucide-react';
import type { ExerciseVisualKey, TempoConfig } from '../data/workouts';
import { EXERCISE_GUIDES } from '../data/exerciseGuides';
import { triggerHaptic } from '../services/native';

export interface ExerciseMotionDemoProps {
  exerciseId: ExerciseVisualKey;
  tempo?: TempoConfig;
  mirror?: boolean;
  compact?: boolean;
  paused?: boolean;
  className?: string;
}

interface MotionProfile {
  kind: 'dynamic' | 'static';
  accent: 'emerald' | 'cyan';
  /** Duration transitioning from start -> peak (ms) */
  toPeakMs: number;
  /** Pause holding peak contraction (ms) */
  holdPeakMs: number;
  /** Duration returning from peak -> start (ms) */
  toStartMs: number;
  /** Brief reset hold at start position (ms) */
  holdStartMs: number;
  startPill: string;
  toPeakPill: string;
  holdPeakPill: string;
  toStartPill: string;
  staticLabel?: string;
}

const MOTION_PROFILES: Record<ExerciseVisualKey, MotionProfile> = {
  pushup: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 2000,
    holdPeakMs: 450,
    toStartMs: 1000,
    holdStartMs: 550,
    startPill: 'Départ',
    toPeakPill: 'Descente 2s',
    holdPeakPill: 'Poitrine bas',
    toStartPill: 'Poussée 1s',
  },
  squat: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 2200,
    holdPeakMs: 500,
    toStartMs: 1200,
    holdStartMs: 550,
    startPill: 'Départ',
    toPeakPill: 'Descente contrôlée',
    holdPeakPill: 'Cuisses parallèles',
    toStartPill: 'Montée',
  },
  bulgarian_squat: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 3000,
    holdPeakMs: 450,
    toStartMs: 1000,
    holdStartMs: 550,
    startPill: 'Départ',
    toPeakPill: 'Descente 3s',
    holdPeakPill: 'Amplitude 90°',
    toStartPill: 'Montée 1s',
  },
  glute_bridge: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 1000,
    holdPeakMs: 2000,
    toStartMs: 2000,
    holdStartMs: 500,
    startPill: 'Départ',
    toPeakPill: 'Montée 1s',
    holdPeakPill: 'Contraction 2s',
    toStartPill: 'Retour 2s',
  },
  superman_pull: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 1000,
    holdPeakMs: 2000,
    toStartMs: 2000,
    holdStartMs: 500,
    startPill: 'Départ (Y)',
    toPeakPill: 'Tirage W',
    holdPeakPill: 'Contraction 2s',
    toStartPill: 'Retour 2s',
  },
  reverse_snow_angel: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 2600,
    holdPeakMs: 1000,
    toStartMs: 2600,
    holdStartMs: 500,
    startPill: 'Départ',
    toPeakPill: 'Balayage lent',
    holdPeakPill: 'Serrage 1s',
    toStartPill: 'Retour lent',
  },
  reverse_lunge: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 2000,
    holdPeakMs: 500,
    toStartMs: 1200,
    holdStartMs: 550,
    startPill: 'Départ',
    toPeakPill: 'Pas arrière',
    holdPeakPill: 'Bas 90°',
    toStartPill: 'Retour',
  },
  cat_cow: {
    kind: 'dynamic',
    accent: 'emerald',
    toPeakMs: 2200,
    holdPeakMs: 1100,
    toStartMs: 2200,
    holdStartMs: 1100,
    startPill: 'Dos rond',
    toPeakPill: 'Transition lente',
    holdPeakPill: 'Dos creux',
    toStartPill: 'Retour dos rond',
  },
  dead_bug: {
    kind: 'static',
    accent: 'emerald',
    toPeakMs: 2000,
    holdPeakMs: 1000,
    toStartMs: 2000,
    holdStartMs: 500,
    startPill: 'Départ',
    toPeakPill: 'Extension 2s',
    holdPeakPill: 'Contrôle 1s',
    toStartPill: 'Retour 2s',
    staticLabel: 'Abdos profonds · Bas du dos plaqué',
  },
  joint_rotations: {
    kind: 'static',
    accent: 'emerald',
    toPeakMs: 1800,
    holdPeakMs: 600,
    toStartMs: 1800,
    holdStartMs: 500,
    startPill: 'Épaules',
    toPeakPill: 'Mobilité',
    holdPeakPill: 'Hanches',
    toStartPill: 'Retour',
    staticLabel: 'Cercles amples · Épaules, hanches, chevilles',
  },
  plank: {
    kind: 'static',
    accent: 'emerald',
    toPeakMs: 0,
    holdPeakMs: 0,
    toStartMs: 0,
    holdStartMs: 0,
    startPill: 'Alignement',
    toPeakPill: 'Tension',
    holdPeakPill: 'Gainage',
    toStartPill: 'Respiration',
    staticLabel: 'Gainage actif · Respiration régulière',
  },
  child_pose: {
    kind: 'static',
    accent: 'cyan',
    toPeakMs: 0,
    holdPeakMs: 0,
    toStartMs: 0,
    holdStartMs: 0,
    startPill: 'Relâchement',
    toPeakPill: 'Respiration',
    holdPeakPill: 'Étirement',
    toStartPill: 'Expiration',
    staticLabel: 'Étirement doux · Inspire 4s / Expire 6s',
  },
  quad_stretch: {
    kind: 'static',
    accent: 'cyan',
    toPeakMs: 0,
    holdPeakMs: 0,
    toStartMs: 0,
    holdStartMs: 0,
    startPill: 'Posture',
    toPeakPill: 'Étirement',
    holdPeakPill: 'Maintien',
    toStartPill: 'Respiration',
    staticLabel: 'Étirement quadriceps · Genoux rapprochés',
  },
};

// Module-level image preload cache (zero flash on step switches)
const preloadedUrls = new Set<string>();

function preloadImage(url: string) {
  if (typeof window === 'undefined' || preloadedUrls.has(url)) return;
  preloadedUrls.add(url);
  const img = new window.Image();
  img.decoding = 'async';
  img.src = url;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

type CyclePhase = 'start' | 'toPeak' | 'holdPeak' | 'toStart';

function resolveProfile(exerciseId: ExerciseVisualKey, tempo?: TempoConfig): MotionProfile {
  const base = MOTION_PROFILES[exerciseId];
  if (!tempo || base.kind !== 'dynamic') return base;

  // Respect explicit exercise tempo semantics:
  // For pull/bridge movements (glute_bridge, superman_pull), `upSec` is concentric to peak and `downSec` is eccentric return.
  // For squats/pushups, `downSec` is eccentric to bottom peak and `upSec` is concentric return.
  const concentricIsPeak =
    exerciseId === 'glute_bridge' ||
    exerciseId === 'superman_pull' ||
    exerciseId === 'reverse_snow_angel';

  const toPeakMs = Math.max(700, (concentricIsPeak ? tempo.upSec : tempo.downSec) * 1000);
  const holdPeakMs = tempo.holdSec > 0 ? tempo.holdSec * 1000 : base.holdPeakMs;
  const toStartMs = Math.max(700, (concentricIsPeak ? tempo.downSec : tempo.upSec) * 1000);

  return {
    ...base,
    toPeakMs,
    holdPeakMs,
    toStartMs,
    holdPeakPill: tempo.holdSec > 0 ? `Contraction ${tempo.holdSec}s` : base.holdPeakPill,
  };
}

export function ExerciseMotionDemo({
  exerciseId,
  tempo,
  mirror = false,
  compact = false,
  paused = false,
  className = '',
}: ExerciseMotionDemoProps) {
  const profile = useMemo(() => resolveProfile(exerciseId, tempo), [exerciseId, tempo]);
  const guide = EXERCISE_GUIDES[exerciseId];
  const isDynamic = profile.kind === 'dynamic';

  const startSrc = `/assets/exercises/${exerciseId}_start.png`;
  const peakSrc = `/assets/exercises/${exerciseId}_peak.png`;

  const [mode, setMode] = useState<'auto' | 'step'>('auto');
  const [manualPose, setManualPose] = useState<'start' | 'peak'>('peak');

  // Driven at 60fps in Auto mode
  const [peakOpacity, setPeakOpacity] = useState<number>(isDynamic ? 0 : 1);
  const [cycleProgress, setCycleProgress] = useState<number>(0);
  const [activePhase, setActivePhase] = useState<CyclePhase>('start');
  const elapsedRef = useRef(0);

  // Preload both frames immediately (and pre-warm on exercise switch)
  useEffect(() => {
    preloadImage(peakSrc);
    if (isDynamic) preloadImage(startSrc);
  }, [isDynamic, peakSrc, startSrc]);

  // Reset cycle cleanly when exercise changes
  useEffect(() => {
    elapsedRef.current = 0;
    setActivePhase('start');
    setCycleProgress(0);
    setPeakOpacity(isDynamic ? 0 : 1);
    setManualPose('peak');
  }, [exerciseId, isDynamic]);

  // Smooth rAF tempo-locked loop for dynamic exercises in Auto mode
  useEffect(() => {
    if (!isDynamic || mode !== 'auto' || paused) return;

    const totalMs =
      profile.holdStartMs + profile.toPeakMs + profile.holdPeakMs + profile.toStartMs;
    if (totalMs <= 0) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(80, Math.max(0, now - lastTs));
      lastTs = now;
      elapsedRef.current = (elapsedRef.current + dt) % totalMs;
      const t = elapsedRef.current;

      const t1 = profile.holdStartMs;
      const t2 = t1 + profile.toPeakMs;
      const t3 = t2 + profile.holdPeakMs;

      let weight = 0;
      let phase: CyclePhase = 'start';

      if (t < t1) {
        weight = 0;
        phase = 'start';
      } else if (t < t2) {
        weight = easeInOutSine((t - t1) / Math.max(1, profile.toPeakMs));
        phase = 'toPeak';
      } else if (t < t3) {
        weight = 1;
        phase = 'holdPeak';
      } else {
        weight = 1 - easeInOutSine((t - t3) / Math.max(1, profile.toStartMs));
        phase = 'toStart';
      }

      setPeakOpacity(weight);
      setCycleProgress(t / totalMs);
      setActivePhase(phase);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isDynamic, mode, paused, profile]);

  const effectivePeakOpacity = !isDynamic
    ? 1
    : mode === 'step'
      ? manualPose === 'peak'
        ? 1
        : 0
      : peakOpacity;

  const isCyan = profile.accent === 'cyan';
  const stageHeight = compact ? 'h-44' : 'h-56';

  const currentPhaseLabel =
    mode === 'step'
      ? manualPose === 'start'
        ? `1. ${guide.phase1Label}`
        : `2. ${guide.phase2Label}`
      : activePhase === 'start'
        ? profile.startPill
        : activePhase === 'toPeak'
          ? profile.toPeakPill
          : activePhase === 'holdPeak'
            ? profile.holdPeakPill
            : profile.toStartPill;

  const isPeakHighlight =
    mode === 'step'
      ? manualPose === 'peak'
      : activePhase === 'holdPeak' || activePhase === 'toPeak';

  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-[#243247] bg-[#090D14] shadow-[0_12px_30px_-14px_rgba(16,185,129,0.22)] ${className}`}
    >
      {/* Visual Stage */}
      <div className={`relative flex w-full items-center justify-center overflow-hidden bg-[#090D14] ${stageHeight}`}>
        {/* Subtle active muscle ambient glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            !isDynamic ? 'anim-exercise-aura' : ''
          }`}
          style={{
            opacity: isDynamic ? 0.14 + effectivePeakOpacity * 0.28 : undefined,
            background: isCyan
              ? 'radial-gradient(circle at 50% 52%, rgba(6, 182, 212, 0.22) 0%, rgba(9, 13, 20, 0) 68%)'
              : 'radial-gradient(circle at 50% 52%, rgba(16, 185, 129, 0.22) 0%, rgba(9, 13, 20, 0) 68%)',
          }}
        />

        {/* Character Frame Layer(s) */}
        <div
          className={`relative h-full w-full max-w-[300px] select-none ${
            mirror ? '-scale-x-100' : ''
          }`}
        >
          {isDynamic ? (
            <>
              <img
                src={startSrc}
                alt={`${guide.title} — position de départ`}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
              <img
                src={peakSrc}
                alt={`${guide.title} — position contraction`}
                draggable={false}
                className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
                  mode === 'step' ? 'transition-opacity duration-300 ease-in-out' : ''
                }`}
                style={{ opacity: effectivePeakOpacity }}
              />
            </>
          ) : (
            <img
              src={peakSrc}
              alt={guide.title}
              draggable={false}
              className={`pointer-events-none h-full w-full object-contain ${
                paused ? '' : 'anim-exercise-breath'
              }`}
            />
          )}
        </div>

        {/* Subtle inner rim */}
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/[0.04]" />
      </div>

      {/* Bottom Tempo Bar, Live Phase Pill & Discreet Auto / Step Toggle */}
      <div className="border-t border-[#1C2738] bg-[#0D1420]/95 px-3 py-2 space-y-2">
        {isDynamic ? (
          <>
            {/* Discreet Tempo Progress Bar */}
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#182233]">
              <div
                className={`h-full rounded-full ${
                  isPeakHighlight
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-[0_0_8px_rgba(16,185,129,0.55)]'
                    : 'bg-cyan-400/75'
                } ${mode === 'step' ? 'transition-all duration-300' : ''}`}
                style={{
                  width:
                    mode === 'step'
                      ? manualPose === 'peak'
                        ? '100%'
                        : '32%'
                      : `${Math.max(4, Math.round(cycleProgress * 100))}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              {/* Live Phase Pill */}
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                    isPeakHighlight
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isPeakHighlight ? 'bg-emerald-400' : 'bg-cyan-400'
                    } ${mode === 'auto' && !paused ? 'animate-pulse' : ''}`}
                  />
                  <span className="truncate">{currentPhaseLabel}</span>
                </span>
              </div>

              {/* Discreet Auto / Étape par étape Toggle */}
              <div className="flex shrink-0 items-center rounded-lg border border-[#243247] bg-[#090D14] p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMode('auto');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                    mode === 'auto'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMode('step');
                    setManualPose(effectivePeakOpacity >= 0.5 ? 'peak' : 'start');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                    mode === 'step'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="h-2.5 w-2.5" />
                  Étape
                </button>
              </div>
            </div>

            {/* Step-by-Step Pose Selector (when toggled) */}
            {mode === 'step' && (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setManualPose('start');
                  }}
                  className={`truncate rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    manualPose === 'start'
                      ? 'border-cyan-400/45 bg-cyan-500/18 text-cyan-200'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-400'
                  }`}
                >
                  1. {guide.phase1Label}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setManualPose('peak');
                  }}
                  className={`truncate rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    manualPose === 'peak'
                      ? 'border-emerald-400/45 bg-emerald-500/18 text-emerald-200'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-400'
                  }`}
                >
                  2. {guide.phase2Label}
                </button>
              </div>
            )}
          </>
        ) : (
          /* Static / Stretch Status Bar */
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                isCyan
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full animate-pulse ${
                  isCyan ? 'bg-cyan-400' : 'bg-emerald-400'
                }`}
              />
              <span className="truncate">{profile.staticLabel ?? guide.phase2Label}</span>
            </span>
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {isCyan ? 'Étirement' : 'Maintien'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
