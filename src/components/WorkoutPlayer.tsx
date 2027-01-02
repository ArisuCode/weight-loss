import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Flame,
  HelpCircle,
  Lock,
  Mic,
  MicOff,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { useMusic } from '../store/MusicContext';
import type { DifficultyRating } from '../store/types';
import { buildRenfoSteps, RENFO_CHAMBRE_BLOCKS, type TempoConfig } from '../data/workouts';
import { ExerciseMotionDemo } from '../components/ExerciseMotionDemo';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';
import { MiniMusicBar } from '../components/MiniMusicBar';
import { CircularTimer, formatClock } from '../components/CircularTimer';
import { PrepCountdown } from '../components/PrepCountdown';
import { usePrepCountdown } from '../hooks/usePrepCountdown';
import {
  playCountdownBeep,
  playRestEndChime,
  playSuccessChime,
  playTempoTick,
  speakFr,
  stopSpeech,
  unlockAudio,
} from '../services/audio';
import { triggerHaptic, useWakeLock } from '../services/native';

interface WorkoutPlayerProps {
  onClose: () => void;
}

interface TempoPhaseState {
  phase: 'down' | 'hold' | 'up';
  label: string;
  count: number;
}

function getTempoSequence(tempo: TempoConfig): TempoPhaseState[] {
  const seq: TempoPhaseState[] = [];
  for (let i = tempo.downSec; i >= 1; i--) {
    seq.push({ phase: 'down', label: 'Descente', count: i });
  }
  for (let i = tempo.holdSec; i >= 1; i--) {
    seq.push({ phase: 'hold', label: 'Tiens', count: i });
  }
  for (let i = tempo.upSec; i >= 1; i--) {
    seq.push({ phase: 'up', label: 'Pousse !', count: i });
  }
  return seq;
}

export function WorkoutPlayer({ onClose }: WorkoutPlayerProps) {
  const { state, stats, updateAudioSettings, recordWorkout } = useAppStore();
  const { onExerciseChange, duckMusic } = useMusic();
  const wakeLocked = useWakeLock(true);

  const steps = useMemo(
    () => buildRenfoSteps(state.progressionOverrides),
    [state.progressionOverrides],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completedVolume, setCompletedVolume] = useState(0);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [finished, setFinished] = useState(false);

  // Summary form state
  const [difficulty, setDifficulty] = useState<DifficultyRating>('perfect');
  const [addedWeightKg, setAddedWeightKg] = useState<number>(
    state.progressionOverrides._global?.lastAddedWeightKg ?? 0,
  );
  const [applyOverload, setApplyOverload] = useState(true);
  const [savedSummary, setSavedSummary] = useState(false);

  const currentStep = steps[stepIndex];
  const isTimed = currentStep?.kind === 'rest' || currentStep?.exercise?.mode === 'time';
  const initialStepSec = isTimed ? (currentStep?.targetDurationSec ?? 30) : 0;

  const [remainingSec, setRemainingSec] = useState(initialStepSec);
  const [tempoIdx, setTempoIdx] = useState(0);
  const lastAnnouncedStepRef = useRef<string | null>(null);

  const { beepsEnabled, voiceEnabled, metronomeEnabled, prepCountdownSec } = state.audioSettings;

  const prevStep = stepIndex > 0 ? steps[stepIndex - 1] : undefined;
  const needsPrep = Boolean(
    currentStep &&
      currentStep.kind === 'exercise' &&
      (stepIndex === 0 || (currentStep.exercise?.mode === 'time' && prevStep?.kind !== 'rest')),
  );

  const prep = usePrepCountdown({
    enabled: needsPrep,
    triggerKey: currentStep?.id ?? `step-${stepIndex}`,
    durationSec: prepCountdownSec,
    paused,
    finished,
    beepsEnabled,
    voiceEnabled,
    announceName: currentStep?.exercise?.name,
    duckMusic,
  });

  // Reset step timer & announce exercise on step transition
  useEffect(() => {
    if (finished || !currentStep) return;
    const nextIsTimed = currentStep.kind === 'rest' || currentStep.exercise?.mode === 'time';
    setRemainingSec(nextIsTimed ? (currentStep.targetDurationSec ?? 30) : 0);
    setTempoIdx(0);

    if (lastAnnouncedStepRef.current !== currentStep.id) {
      const hadPreviousStep = lastAnnouncedStepRef.current !== null;
      lastAnnouncedStepRef.current = currentStep.id;
      if (hadPreviousStep && currentStep.kind === 'exercise') {
        onExerciseChange();
      }
      if (voiceEnabled && !needsPrep) {
        if (currentStep.kind === 'rest') {
          speakFr(`Repos ${currentStep.targetDurationSec} secondes.`);
        } else if (currentStep.exercise) {
          const goalText =
            currentStep.exercise.mode === 'time'
              ? `${currentStep.targetDurationSec} secondes`
              : `${currentStep.targetReps} répétitions`;
          speakFr(`${currentStep.exercise.name}. ${goalText}.`);
        }
      }
    }
  }, [currentStep, finished, needsPrep, onExerciseChange, voiceEnabled]);

  // Cleanup TTS on unmount
  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const goNextStep = useCallback(() => {
    unlockAudio();
    if (!currentStep) return;
    if (currentStep.kind === 'exercise') {
      const addVol = currentStep.exercise?.mode === 'reps' ? (currentStep.targetReps ?? 0) : (currentStep.targetDurationSec ?? 0);
      setCompletedVolume((v) => v + addVol);
    }

    if (stepIndex + 1 >= steps.length) {
      setFinished(true);
      triggerHaptic('success');
      if (beepsEnabled) playSuccessChime();
      if (voiceEnabled) speakFr('Bravo ! Séance terminée. Pense à noter ton ressenti.');
      return;
    }

    const nextStep = steps[stepIndex + 1];
    const nextHasPrep = Boolean(
      nextStep &&
        nextStep.kind === 'exercise' &&
        nextStep.exercise?.mode === 'time' &&
        currentStep.kind !== 'rest',
    );
    if (!nextHasPrep) {
      if (currentStep.kind === 'rest' && beepsEnabled) {
        playRestEndChime();
      } else if (beepsEnabled) {
        playCountdownBeep(true);
      }
    }
    triggerHaptic('medium');
    setStepIndex((i) => i + 1);
  }, [beepsEnabled, currentStep, stepIndex, steps, voiceEnabled]);

  // Total workout elapsed clock
  useEffect(() => {
    if (paused || finished || prep.isCounting) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, finished, prep.isCounting]);

  // Active timed step countdown
  useEffect(() => {
    if (paused || finished || prep.isCounting || !isTimed || !currentStep) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        const next = prev - 1;
        if (next > 0 && next <= 3) {
          if (beepsEnabled) playCountdownBeep(false);
          triggerHaptic('light');
        }
        if (next <= 0) {
          window.setTimeout(() => goNextStep(), 0);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [beepsEnabled, currentStep, finished, goNextStep, isTimed, paused, prep.isCounting]);

  // Tempo metronome tick for controlled rep-based exercises
  const activeTempo = currentStep?.kind === 'exercise' ? currentStep.exercise?.tempo : undefined;
  const tempoSeq = useMemo(
    () => (activeTempo ? getTempoSequence(activeTempo) : []),
    [activeTempo],
  );

  useEffect(() => {
    if (paused || finished || prep.isCounting || !metronomeEnabled || tempoSeq.length === 0) return;
    const currentTick = tempoSeq[tempoIdx % tempoSeq.length];
    if (beepsEnabled) playTempoTick(currentTick.phase);
    if (voiceEnabled && currentTick.phase === 'up') {
      speakFr('Pousse !', 1.15);
    }

    const id = window.setInterval(() => {
      setTempoIdx((i) => (i + 1) % tempoSeq.length);
    }, 1000);
    return () => window.clearInterval(id);
  }, [beepsEnabled, finished, metronomeEnabled, paused, prep.isCounting, tempoIdx, tempoSeq, voiceEnabled]);

  const currentTempoState = tempoSeq.length > 0 ? tempoSeq[tempoIdx % tempoSeq.length] : null;
  const progressPct = Math.round(((stepIndex + (finished ? 1 : 0)) / Math.max(1, steps.length)) * 100);
  const blockNumber =
    Math.max(1, RENFO_CHAMBRE_BLOCKS.findIndex((b) => b.id === currentStep?.blockId) + 1);

  const handleAdjustTimer = (delta: number) => {
    if (!isTimed) return;
    triggerHaptic('light');
    setRemainingSec((s) => Math.max(5, s + delta));
  };

  const handleSaveFinish = () => {
    if (savedSummary) {
      onClose();
      return;
    }
    triggerHaptic('success');
    recordWorkout(
      {
        type: 'strength',
        title: 'Renfo Chambre Silencieux',
        durationSec: Math.max(60, elapsedSec),
        totalVolume: completedVolume,
        difficulty,
        addedWeightKg: addedWeightKg > 0 ? addedWeightKg : undefined,
      },
      difficulty === 'easy' && applyOverload,
    );
    setSavedSummary(true);
    onClose();
  };

  // Completion Summary Screen
  if (finished) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#090D14] px-5 safe-top safe-bottom overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-between py-6">
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.25)]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-50">
                Séance validée !
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Renfo Chambre Silencieux terminé
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
                <div className="tabular-nums text-lg font-bold text-slate-50">
                  {formatClock(elapsedSec)}
                </div>
                <div className="text-[11px] text-slate-400">Durée</div>
              </div>
              <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
                <div className="tabular-nums text-lg font-bold text-emerald-400">
                  {completedVolume}
                </div>
                <div className="text-[11px] text-slate-400">Volume</div>
              </div>
              <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
                <div className="flex items-center justify-center gap-1 tabular-nums text-lg font-bold text-amber-400">
                  <Flame className="h-4 w-4" />
                  {Math.max(1, stats.streak)}
                </div>
                <div className="text-[11px] text-slate-400">Streak</div>
              </div>
            </div>

            {/* Difficulty selector */}
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Ressenti de la séance
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'easy', label: 'Facile', desc: '+2 reps / +5s' },
                  { id: 'perfect', label: 'Parfait', desc: 'Maintenir' },
                  { id: 'hard', label: 'Dur', desc: 'Consolider' },
                ] as { id: DifficultyRating; label: string; desc: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setDifficulty(opt.id);
                    }}
                    className={`rounded-2xl border p-3 text-center transition-all ${
                      difficulty === opt.id
                        ? opt.id === 'easy'
                          ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                          : opt.id === 'perfect'
                            ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                            : 'border-amber-400 bg-amber-500/15 text-amber-200'
                        : 'border-[#1F2A3C] bg-[#131A26] text-slate-400'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-80">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {difficulty === 'easy' && (
              <motion.label
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <div className="text-xs font-bold text-emerald-200">
                      Surcharge progressive proposée
                    </div>
                    <div className="text-[11px] text-emerald-100/75">
                      Appliquer automatiquement +2 reps (et +5s planche) pour la prochaine séance.
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={applyOverload}
                  onChange={(e) => setApplyOverload(e.target.checked)}
                  className="h-5 w-5 accent-emerald-500"
                />
              </motion.label>
            )}

            {/* Backpack added weight */}
            <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-200">Lest (sac à dos)</div>
                  <div className="text-[11px] text-slate-400">Optionnel pour squats bulgares &amp; pont</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddedWeightKg((w) => Math.max(0, w - 2))}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#090D14] text-slate-300"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="tabular-nums w-14 text-center text-sm font-bold text-slate-100">
                    +{addedWeightKg} kg
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddedWeightKg((w) => Math.min(24, w + 2))}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#090D14] text-slate-300"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveFinish}
            className="mt-6 w-full rounded-2xl bg-emerald-500 py-4 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(16,185,129,0.3)] active:scale-[0.98]"
          >
            Enregistrer &amp; Terminer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#090D14] safe-top safe-bottom">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-64 transition-colors duration-500 ${
          currentStep.kind === 'rest'
            ? 'bg-[radial-gradient(ellipse_90%_65%_at_50%_-10%,rgba(6,182,212,0.22),transparent_75%)]'
            : 'bg-[radial-gradient(ellipse_90%_65%_at_50%_-10%,rgba(16,185,129,0.22),transparent_75%)]'
        }`}
      />
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[430px] flex-col px-4 pb-3">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 pb-2">
          <button
            type="button"
            onClick={() => setShowQuitConfirm(true)}
            aria-label="Quitter la séance"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#131A26] text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="text-center min-w-0">
            <div className="truncate text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Bloc {blockNumber}/{RENFO_CHAMBRE_BLOCKS.length} · {currentStep.blockTitle}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
              {currentStep.totalRounds > 1 ? (
                <>
                  <span>
                    Tour {currentStep.round}/{currentStep.totalRounds}
                  </span>
                  <span className="flex items-center gap-1">
                    {Array.from({ length: currentStep.totalRounds }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 w-3 rounded-full transition-colors ${
                          i < currentStep.round ? 'bg-emerald-400' : 'bg-[#26344A]'
                        }`}
                      />
                    ))}
                  </span>
                </>
              ) : (
                <span>Séquence unique</span>
              )}
              <span>· {formatClock(elapsedSec)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateAudioSettings({ beepsEnabled: !beepsEnabled })}
              aria-label="Activer ou couper les bips audio"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                beepsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#1F2A3C] bg-[#131A26] text-slate-500'
              }`}
            >
              {beepsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => updateAudioSettings({ voiceEnabled: !voiceEnabled })}
              aria-label="Activer ou couper la voix coach FR"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                voiceEnabled
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-[#1F2A3C] bg-[#131A26] text-slate-500'
              }`}
            >
              {voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Progress Bar & WakeLock Pill */}
        <div className="mb-2 space-y-1.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#131A26]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1">
              <Lock className={`h-3 w-3 ${wakeLocked ? 'text-emerald-400' : 'text-slate-500'}`} />
              {wakeLocked ? 'Écran maintenu actif' : 'Mode écran actif prêt'}
            </span>
            <span className="tabular-nums font-semibold text-slate-400">
              {progressPct}% de la séance
            </span>
          </div>
        </div>

        {/* Discreet inline music control bar */}
        <MiniMusicBar variant="player" className="mb-2 shrink-0" />

        {/* Main Content */}
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y py-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div className="flex min-h-full flex-col items-center justify-center gap-4">
          {currentStep.kind === 'rest' ? (
            <div className="flex flex-col items-center text-center gap-4">
              <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
                Repos entre tours
              </span>
              <CircularTimer
                remainingSec={remainingSec}
                totalSec={currentStep.targetDurationSec ?? 60}
                size={210}
                accent="cyan"
                label="Récupération"
                sublabel={currentStep.nextExerciseName ? `Ensuite : ${currentStep.nextExerciseName}` : undefined}
              />
              <p className="max-w-[260px] text-xs text-slate-400">
                Respire profondément par le nez, relâche les épaules et bois une gorgée d’eau.
              </p>
            </div>
          ) : currentStep.exercise ? (
            <div className="flex w-full flex-col items-center gap-3">
              {/* Live Unified Motion Demo (always unobstructed, during 3s prep countdown & active exercise) */}
              {currentStep.exercise.mode === 'time' ? (
                <div className="relative flex w-full flex-col items-center gap-2.5">
                  <ExerciseMotionDemo
                    exerciseId={currentStep.exercise.visualKey}
                    tempo={currentStep.exercise.tempo}
                    mirror={currentStep.exercise.id === 'quad_stretch_right'}
                    paused={paused}
                    compact
                  />
                  {prep.isVisible ? (
                    <PrepCountdown
                      secondsLeft={prep.secondsLeft}
                      totalSeconds={prep.totalSeconds}
                      isGoFlash={prep.isGoFlash}
                      accent={currentStep.blockAccent}
                      subtitle={`Mets-toi en position · ${formatClock(currentStep.targetDurationSec ?? 30)}`}
                      paused={paused}
                      onAdd3s={prep.add3s}
                      onSkip={prep.skip}
                    />
                  ) : (
                    <CircularTimer
                      remainingSec={remainingSec}
                      totalSec={currentStep.targetDurationSec ?? 30}
                      size={128}
                      strokeWidth={8}
                      accent={currentStep.blockAccent}
                      label="Maintiens"
                    />
                  )}
                </div>
              ) : (
                <div className="relative flex w-full flex-col items-center gap-2.5">
                  <ExerciseMotionDemo
                    exerciseId={currentStep.exercise.visualKey}
                    tempo={currentStep.exercise.tempo}
                    paused={paused}
                    compact
                  />
                  {prep.isVisible && (
                    <PrepCountdown
                      secondsLeft={prep.secondsLeft}
                      totalSeconds={prep.totalSeconds}
                      isGoFlash={prep.isGoFlash}
                      accent={currentStep.blockAccent}
                      subtitle={`Mets-toi en position · ${currentStep.targetReps} reps`}
                      paused={paused}
                      onAdd3s={prep.add3s}
                      onSkip={prep.skip}
                    />
                  )}
                </div>
              )}

              {/* Title & target */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-slate-50">
                    {currentStep.exercise.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setPaused(true);
                      setShowGuide(true);
                    }}
                    aria-label="Comment faire cet exercice"
                    className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-1 text-[11px] font-bold text-cyan-200 active:scale-95"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Guide
                  </button>
                </div>
                {currentStep.exercise.mode === 'reps' && (
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="tabular-nums text-2xl font-extrabold text-emerald-400">
                      {currentStep.targetReps} reps
                    </span>
                    {currentStep.exercise.repsLabel && (
                      <span className="rounded-full bg-[#131A26] border border-[#1F2A3C] px-2.5 py-0.5 text-xs font-medium text-slate-300">
                        {currentStep.exercise.repsLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Tempo metronome pill */}
              {activeTempo && currentTempoState && (
                <button
                  type="button"
                  onClick={() => updateAudioSettings({ metronomeEnabled: !metronomeEnabled })}
                  className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    metronomeEnabled
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-[#1F2A3C] bg-[#131A26]'
                  }`}
                >
                  <div className="text-left">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Métronome tempo {metronomeEnabled ? 'actif' : 'coupé'}
                    </div>
                    <div className="text-xs text-slate-300">{activeTempo.label}</div>
                  </div>
                  {metronomeEnabled ? (
                    <div
                      className={`rounded-xl px-3 py-1 text-center font-bold tabular-nums ${
                        currentTempoState.phase === 'up'
                          ? 'bg-emerald-500 text-[#090D14]'
                          : currentTempoState.phase === 'hold'
                            ? 'bg-amber-500/25 text-amber-300'
                            : 'bg-cyan-500/20 text-cyan-200'
                      }`}
                    >
                      <span className="text-xs">{currentTempoState.label}</span>{' '}
                      <span className="text-sm">{currentTempoState.count}</span>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">Activer</span>
                  )}
                </button>
              )}

              {/* 2 Precise technical cues */}
              <div className="w-full space-y-1.5 rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3">
                <div className="flex items-start gap-2 text-xs text-slate-200">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-400">
                    1
                  </span>
                  <span>{currentStep.exercise.cue1}</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-slate-200">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] font-bold text-cyan-400">
                    2
                  </span>
                  <span>{currentStep.exercise.cue2}</span>
                </div>
              </div>
            </div>
          ) : null}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="pt-2 space-y-2">
          {!isTimed && !prep.isCounting && (
            <button
              type="button"
              onClick={goNextStep}
              className="btn-emerald-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold active:scale-[0.98]"
            >
              <CheckCircle2 className="h-5 w-5" />
              Série terminée
            </button>
          )}

          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => handleAdjustTimer(-15)}
              disabled={!isTimed || prep.isCounting}
              className="rounded-xl border border-[#1F2A3C] bg-[#131A26] py-3 text-xs font-bold text-slate-200 disabled:opacity-35 active:scale-95 tabular-nums"
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setPaused((p) => !p);
              }}
              className="flex items-center justify-center gap-1 rounded-xl border border-[#1F2A3C] bg-[#182233] py-3 text-xs font-bold text-slate-100 active:scale-95"
            >
              {paused ? <Play className="h-4 w-4 fill-current text-emerald-400" /> : <Pause className="h-4 w-4 fill-current" />}
              {paused ? 'Go' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => handleAdjustTimer(15)}
              disabled={!isTimed || prep.isCounting}
              className="rounded-xl border border-[#1F2A3C] bg-[#131A26] py-3 text-xs font-bold text-slate-200 disabled:opacity-35 active:scale-95 tabular-nums"
            >
              +15s
            </button>
            <button
              type="button"
              onClick={goNextStep}
              disabled={prep.isCounting}
              className="flex items-center justify-center gap-1 rounded-xl border border-[#1F2A3C] bg-[#131A26] py-3 text-xs font-bold text-amber-300 disabled:opacity-35 active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
              Passer
            </button>
          </div>
        </div>
      </div>

      {/* Exercise Guide Modal */}
      {showGuide && currentStep?.exercise && (
        <ExerciseGuideModal
          visualKey={currentStep.exercise.visualKey}
          tempo={currentStep.exercise.tempo}
          mirror={currentStep.exercise.id === 'quad_stretch_right'}
          onClose={() => setShowGuide(false)}
        />
      )}

      {/* Quit confirmation modal */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[330px] rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-5 text-center shadow-2xl">
            <h3 className="text-base font-bold text-slate-50">Quitter la séance ?</h3>
            <p className="mt-1.5 text-xs text-slate-400">
              Ta progression en cours ne sera pas enregistrée.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                className="flex-1 rounded-xl border border-[#1F2A3C] bg-[#090D14] py-2.5 text-xs font-semibold text-slate-200"
              >
                Continuer
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                className="flex-1 rounded-xl bg-rose-500/90 py-2.5 text-xs font-bold text-white"
              >
                Quitter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
