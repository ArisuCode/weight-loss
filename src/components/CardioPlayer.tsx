import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { CardioMode, DifficultyRating } from '../store/types';
import { CircularTimer, formatClock } from './CircularTimer';
import { playCountdownBeep, playRestEndChime, playSuccessChime, speakFr, unlockAudio } from '../services/audio';
import { triggerHaptic, useWakeLock } from '../services/native';

interface CardioPlayerProps {
  initialMode: CardioMode;
  effortSec: number;
  restSec: number;
  rounds: number;
  onClose: () => void;
}

const MODE_LABELS: Record<CardioMode, string> = {
  brisk_walk: 'Marche rapide',
  jogging: 'Footing',
  intervals: 'Fractionné',
};

export function CardioPlayer({
  initialMode,
  effortSec,
  restSec,
  rounds,
  onClose,
}: CardioPlayerProps) {
  const { state, updateAudioSettings, recordWorkout } = useAppStore();
  const wakeLocked = useWakeLock(true);
  const { beepsEnabled, voiceEnabled } = state.audioSettings;

  const isIntervals = initialMode === 'intervals';
  const [running, setRunning] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'effort' | 'rest'>('effort');
  const [phaseRemaining, setPhaseRemaining] = useState(effortSec);
  const [finished, setFinished] = useState(false);

  const [difficulty, setDifficulty] = useState<DifficultyRating>('perfect');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    unlockAudio();
    if (voiceEnabled) {
      speakFr(
        isIntervals
          ? `Fractionné lancé. Tour 1 sur ${rounds}. C’est parti !`
          : `${MODE_LABELS[initialMode]} lancé. Bon rythme !`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!running || finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (isIntervals) {
        setPhaseRemaining((prev) => {
          const next = prev - 1;
          if (next > 0 && next <= 3) {
            if (beepsEnabled) playCountdownBeep(false);
            triggerHaptic('light');
          }
          if (next <= 0) {
            if (phase === 'effort') {
              if (round >= rounds) {
                setFinished(true);
                setRunning(false);
                if (beepsEnabled) playSuccessChime();
                if (voiceEnabled) speakFr('Fractionné terminé ! Excellent travail.');
                triggerHaptic('success');
                return 0;
              }
              setPhase('rest');
              if (beepsEnabled) playRestEndChime();
              if (voiceEnabled) speakFr(`Récupération ${restSec} secondes.`);
              triggerHaptic('medium');
              return restSec;
            } else {
              const nextRound = round + 1;
              setRound(nextRound);
              setPhase('effort');
              if (beepsEnabled) playCountdownBeep(true);
              if (voiceEnabled) speakFr(`Tour ${nextRound}. Accélère !`);
              triggerHaptic('medium');
              return effortSec;
            }
          }
          return next;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [beepsEnabled, effortSec, finished, isIntervals, phase, restSec, round, rounds, running, voiceEnabled]);

  const handleSave = () => {
    triggerHaptic('success');
    recordWorkout({
      type: 'cardio',
      cardioMode: initialMode,
      title: MODE_LABELS[initialMode],
      durationSec: Math.max(30, elapsedSec),
      totalVolume: isIntervals ? round : Math.max(1, Math.round(elapsedSec / 60)),
      difficulty,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  if (finished) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#090D14] px-5 safe-top safe-bottom overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-between py-6">
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-500/15 text-cyan-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-4 text-2xl font-bold text-slate-50">
                {MODE_LABELS[initialMode]} terminé !
              </h2>
              <p className="tabular-nums mt-1 text-lg font-bold text-cyan-300">
                {formatClock(elapsedSec)}
                {isIntervals ? ` · ${rounds} tours` : ''}
              </p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Journal de ressenti
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'easy', label: 'Facile' },
                  { id: 'perfect', label: 'Parfait' },
                  { id: 'hard', label: 'Dur' },
                ] as { id: DifficultyRating; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDifficulty(opt.id)}
                    className={`rounded-2xl border py-3 text-sm font-bold ${
                      difficulty === opt.id
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                        : 'border-[#1F2A3C] bg-[#131A26] text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">Note rapide (optionnel)</span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex : souffle régulier, bonne énergie malgré la chaleur..."
                className="w-full rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="mt-6 w-full rounded-2xl bg-cyan-500 py-4 text-sm font-bold text-[#090D14] active:scale-[0.98]"
          >
            Sauvegarder la sortie
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#090D14] safe-top safe-bottom">
      <div className="mx-auto flex h-full w-full max-w-[430px] flex-col justify-between px-5 pb-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer cardio"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#131A26] text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              {MODE_LABELS[initialMode]}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-slate-500">
              <Lock className={`h-3 w-3 ${wakeLocked ? 'text-emerald-400' : 'text-slate-500'}`} />
              {wakeLocked ? 'Écran actif' : 'Veille auto bloquée'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateAudioSettings({ beepsEnabled: !beepsEnabled })}
            aria-label="Audio bips"
            className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
              beepsEnabled
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                : 'border-[#1F2A3C] bg-[#131A26] text-slate-500'
            }`}
          >
            {beepsEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        </div>

        <div className="flex flex-col items-center gap-6">
          {isIntervals ? (
            <>
              <span
                className={`rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider ${
                  phase === 'effort'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-cyan-500/20 text-cyan-300'
                }`}
              >
                {phase === 'effort' ? 'Effort intense' : 'Récupération active'}
              </span>
              <CircularTimer
                remainingSec={phaseRemaining}
                totalSec={phase === 'effort' ? effortSec : restSec}
                size={236}
                strokeWidth={12}
                accent={phase === 'effort' ? 'emerald' : 'cyan'}
                label={`Tour ${round} / ${rounds}`}
                sublabel={`Total ${formatClock(elapsedSec)}`}
              />
            </>
          ) : (
            <div className="flex flex-col items-center">
              <span className="mb-3 rounded-full bg-cyan-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
                Chrono libre
              </span>
              <CircularTimer
                remainingSec={elapsedSec % 60}
                totalSec={60}
                size={236}
                strokeWidth={12}
                accent="cyan"
                label="Temps écoulé"
                sublabel={formatClock(elapsedSec)}
              />
              <div className="tabular-nums mt-4 text-3xl font-extrabold text-slate-50">
                {formatClock(elapsedSec)}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setElapsedSec(0);
                setRound(1);
                setPhase('effort');
                setPhaseRemaining(effortSec);
              }}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#1F2A3C] bg-[#131A26] py-3.5 text-[11px] font-semibold text-slate-300"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                setRunning((r) => !r);
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 py-3.5 text-sm font-bold text-[#090D14]"
            >
              {running ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              {running ? 'Pause' : 'Go'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setFinished(true);
              }}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-500/35 bg-emerald-500/15 py-3.5 text-[11px] font-bold text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Terminer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
