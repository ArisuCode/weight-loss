import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  MapPin,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Satellite,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { useMusic } from '../store/MusicContext';
import type { CardioMode, DifficultyRating, GpsPoint } from '../store/types';
import { CircularTimer, formatClock } from './CircularTimer';
import { MiniMusicBar } from './MiniMusicBar';
import { PrepCountdown } from './PrepCountdown';
import { RouteMap } from './RouteMap';
import { usePrepCountdown } from '../hooks/usePrepCountdown';
import {
  playCountdownBeep,
  playRestEndChime,
  playSuccessChime,
  speakFr,
  stopSpeech,
} from '../services/audio';
import { triggerHaptic, useWakeLock } from '../services/native';
import {
  compactRoute,
  computeAvgPaceSecPerKm,
  computeRouteDistanceMeters,
  formatDistance,
  formatPace,
  shouldAcceptPoint,
  startGpsWatch,
  type GpsStatus,
} from '../services/gps';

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
  const { duckMusic } = useMusic();
  const wakeLocked = useWakeLock(true);
  const { beepsEnabled, voiceEnabled, prepCountdownSec } = state.audioSettings;

  const isIntervals = initialMode === 'intervals';
  const [running, setRunning] = useState(true);
  const [prepResetSeq, setPrepResetSeq] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'effort' | 'rest'>('effort');
  const [phaseRemaining, setPhaseRemaining] = useState(effortSec);
  const [finished, setFinished] = useState(false);

  const prep = usePrepCountdown({
    enabled: true,
    triggerKey: `cardio-${initialMode}-${prepResetSeq}`,
    durationSec: prepCountdownSec,
    paused: !running,
    finished,
    beepsEnabled,
    voiceEnabled,
    announceName: isIntervals ? `Fractionné, ${rounds} tours` : MODE_LABELS[initialMode],
    duckMusic,
  });

  // GPS tracking state
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('searching');
  const [gpsAccuracy, setGpsAccuracy] = useState<number | undefined>(undefined);
  const [route, setRoute] = useState<GpsPoint[]>([]);
  const [pocketMode, setPocketMode] = useState(false);

  const runningRef = useRef(running);
  const finishedRef = useRef(finished);
  const preppingRef = useRef(prep.isCounting);
  runningRef.current = running;
  finishedRef.current = finished;
  preppingRef.current = prep.isCounting;

  // Completion form
  const [difficulty, setDifficulty] = useState<DifficultyRating>('perfect');
  const [manualDistanceInput, setManualDistanceInput] = useState('');
  const [notes, setNotes] = useState('');

  const gpsDistanceMeters = computeRouteDistanceMeters(route);
  const parsedManualMeters = parseInt(manualDistanceInput, 10);
  const distanceMeters =
    manualDistanceInput.trim().length > 0 && Number.isFinite(parsedManualMeters) && parsedManualMeters >= 0
      ? parsedManualMeters
      : gpsDistanceMeters;
  const avgPace = computeAvgPaceSecPerKm(elapsedSec, distanceMeters);

  // Cleanup TTS on unmount
  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Live GPS watcher lifecycle
  useEffect(() => {
    if (!gpsEnabled || finished) {
      if (!gpsEnabled) setGpsStatus('idle');
      return;
    }

    let cancelled = false;
    let stopFn: (() => Promise<void>) | null = null;

    startGpsWatch(
      (pt) => {
        if (cancelled || !runningRef.current || finishedRef.current || preppingRef.current) return;
        setRoute((prev) => {
          const last = prev[prev.length - 1];
          if (!shouldAcceptPoint(last, pt)) return prev;
          return [...prev, pt];
        });
      },
      (status, acc) => {
        if (cancelled) return;
        setGpsStatus(status);
        if (acc !== undefined) setGpsAccuracy(acc);
      },
    ).then((handle) => {
      if (cancelled) {
        handle.stop().catch(() => undefined);
      } else {
        stopFn = handle.stop;
      }
    });

    return () => {
      cancelled = true;
      if (stopFn) stopFn().catch(() => undefined);
    };
  }, [gpsEnabled, finished]);

  // Timer tick (waits for get-ready countdown)
  useEffect(() => {
    if (!running || finished || prep.isCounting) return;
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
  }, [beepsEnabled, effortSec, finished, isIntervals, phase, prep.isCounting, restSec, round, rounds, running, voiceEnabled]);

  const handleSave = () => {
    triggerHaptic('success');
    const savedRoute = route.length >= 2 ? compactRoute(route) : undefined;
    recordWorkout({
      type: 'cardio',
      cardioMode: initialMode,
      title: MODE_LABELS[initialMode],
      durationSec: Math.max(30, elapsedSec),
      totalVolume: isIntervals ? round : Math.max(1, Math.round(elapsedSec / 60)),
      difficulty,
      distanceMeters,
      avgPaceSecPerKm: avgPace,
      route: savedRoute,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const fallbackCenter = {
    lat: state.prayerSettings.latitude,
    lng: state.prayerSettings.longitude,
  };

  // OLED Power-Saving Pocket Overlay (keeps Wake Lock & GPS alive with pure black screen)
  if (pocketMode && !finished) {
    return (
      <div className="fixed inset-0 z-60 flex flex-col items-center justify-between bg-black px-6 py-12 text-center select-none">
        <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-600">
          Mode Poche OLED · GPS Actif
        </div>
        <div className="space-y-3">
          <div className="tabular-nums text-5xl font-extrabold text-emerald-500/80">
            {formatDistance(distanceMeters)}
          </div>
          <div className="tabular-nums text-2xl font-bold text-slate-500">
            {formatClock(elapsedSec)}
          </div>
          <div className="tabular-nums text-xs font-medium text-slate-600">
            Allure {formatPace(avgPace)} /km
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            setPocketMode(false);
          }}
          className="flex items-center gap-2 rounded-full border border-slate-800 bg-[#0A0F15] px-6 py-3 text-xs font-bold text-slate-400 active:scale-95"
        >
          <Unlock className="h-4 w-4 text-emerald-500" />
          Réveiller l’écran
        </button>
      </div>
    );
  }

  // Completion Summary Screen
  if (finished) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#090D14] px-5 safe-top safe-bottom overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-between py-5">
          <div className="space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-cyan-500/15 text-cyan-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-3 text-2xl font-extrabold text-white">
                {MODE_LABELS[initialMode]} terminé !
              </h2>
            </div>

            {/* Saved route summary preview */}
            {route.length > 0 && (
              <RouteMap route={route} fallbackCenter={fallbackCenter} live={false} heightClass="h-44" />
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="card-oled rounded-2xl p-3 text-center">
                <div className="tabular-nums text-lg font-extrabold text-emerald-400">
                  {formatDistance(distanceMeters)}
                </div>
                <div className="text-[10px] font-semibold text-slate-400">Distance</div>
              </div>
              <div className="card-oled rounded-2xl p-3 text-center">
                <div className="tabular-nums text-lg font-extrabold text-white">
                  {formatClock(elapsedSec)}
                </div>
                <div className="text-[10px] font-semibold text-slate-400">Durée</div>
              </div>
              <div className="card-oled rounded-2xl p-3 text-center">
                <div className="tabular-nums text-lg font-extrabold text-cyan-300">
                  {formatPace(avgPace)}
                </div>
                <div className="text-[10px] font-semibold text-slate-400">min/km</div>
              </div>
            </div>

            {gpsDistanceMeters === 0 && (
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#243247] bg-[#131A26] px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-300">Distance manuelle (mètres)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={50000}
                  placeholder="ex: 1200"
                  value={manualDistanceInput}
                  onChange={(e) => setManualDistanceInput(e.target.value)}
                  className="w-28 rounded-xl border border-[#243247] bg-[#090D14] px-3 py-1.5 text-right text-xs font-bold text-emerald-300 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none tabular-nums"
                />
              </label>
            )}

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
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex : souffle régulier, parcours fluide…"
                className="w-full rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="btn-cyan-glow mt-5 w-full rounded-2xl py-4 text-sm font-extrabold active:scale-[0.98]"
          >
            Sauvegarder la sortie
          </button>
        </div>
      </div>
    );
  }

  const gpsBadge =
    !gpsEnabled
      ? { label: 'GPS coupé', color: 'text-slate-400 border-[#243247] bg-[#131A26]' }
      : gpsStatus === 'tracking'
        ? {
            label: gpsAccuracy ? `GPS ±${gpsAccuracy}m` : 'GPS actif',
            color: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15',
          }
        : gpsStatus === 'denied'
          ? { label: 'GPS refusé', color: 'text-rose-300 border-rose-400/40 bg-rose-500/15' }
          : gpsStatus === 'unavailable'
            ? { label: 'GPS indispo', color: 'text-amber-300 border-amber-400/40 bg-amber-500/15' }
            : { label: 'Recherche GPS…', color: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/15' };

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain touch-pan-y bg-[#090D14] safe-top safe-bottom">
      <div className="mx-auto flex min-h-full w-full max-w-[430px] flex-col justify-between gap-2 px-4 pb-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 pb-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer cardio"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#243247] bg-[#131A26] text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="text-center min-w-0">
            <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-400">
              {MODE_LABELS[initialMode]}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <Lock className={`h-3 w-3 ${wakeLocked ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>{wakeLocked ? 'Écran actif' : 'Veille bloquée'}</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setPocketMode(true);
              }}
              aria-label="Mode poche OLED noir"
              title="Mode poche éco OLED"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#243247] bg-[#131A26] text-slate-300"
            >
              <Moon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => updateAudioSettings({ beepsEnabled: !beepsEnabled })}
              aria-label="Audio bips"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                beepsEnabled
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-[#243247] bg-[#131A26] text-slate-500'
              }`}
            >
              {beepsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Discreet inline music control bar */}
        <MiniMusicBar variant="player" className="shrink-0" />

        {/* Live Map + GPS Status */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setGpsEnabled((e) => !e);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${gpsBadge.color}`}
            >
              <Satellite className="h-3 w-3" />
              {gpsBadge.label}
            </button>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <MapPin className="h-3 w-3 text-emerald-400" />
              {state.prayerSettings.cityName}
            </span>
          </div>

          <RouteMap
            route={route}
            fallbackCenter={fallbackCenter}
            live={running && !prep.isCounting}
            heightClass={isIntervals || prep.isVisible ? 'h-36' : 'h-56'}
          />
        </div>

        {/* Get-Ready Countdown (non-blocking, keeps GPS & map visible) */}
        {prep.isVisible && (
          <PrepCountdown
            secondsLeft={prep.secondsLeft}
            totalSeconds={prep.totalSeconds}
            isGoFlash={prep.isGoFlash}
            accent="cyan"
            subtitle={
              isIntervals
                ? `${effortSec}s effort / ${restSec}s récup · ${rounds} tours`
                : `${MODE_LABELS[initialMode]} · Suivi GPS prêt`
            }
            paused={!running}
            onAdd3s={prep.add3s}
            onSkip={prep.skip}
          />
        )}

        {/* Live Metrics Row (Distance / Temps / Allure) */}
        <div className="grid grid-cols-3 gap-2 py-2">
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-xl font-extrabold text-emerald-400">
              {formatDistance(distanceMeters)}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Distance
            </div>
          </div>
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-xl font-extrabold text-white">
              {formatClock(elapsedSec)}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Chrono
            </div>
          </div>
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-xl font-extrabold text-cyan-300">
              {formatPace(avgPace)}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Allure /km
            </div>
          </div>
        </div>

        {/* Interval Ring (shown in Fractionné mode) */}
        {isIntervals && (
          <div className="flex items-center justify-center gap-4 py-1">
            <CircularTimer
              remainingSec={phaseRemaining}
              totalSec={phase === 'effort' ? effortSec : restSec}
              size={128}
              strokeWidth={9}
              accent={phase === 'effort' ? 'emerald' : 'cyan'}
              label={`Tour ${round}/${rounds}`}
            />
            <div className="space-y-1.5">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                  phase === 'effort'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-cyan-500/20 text-cyan-300'
                }`}
              >
                {phase === 'effort' ? 'Effort intense' : 'Récupération'}
              </span>
              <p className="max-w-[140px] text-xs text-slate-400">
                {phase === 'effort'
                  ? 'Maintiens un rythme soutenu jusqu’au bip.'
                  : 'Marche active et calme ton souffle.'}
              </p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setElapsedSec(0);
              setRoute([]);
              setRound(1);
              setPhase('effort');
              setPhaseRemaining(effortSec);
              setRunning(true);
              setPrepResetSeq((n) => n + 1);
            }}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#243247] bg-[#131A26] py-3 text-[11px] font-semibold text-slate-300"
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
            className="btn-cyan-glow flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold"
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
            className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 py-3 text-[11px] font-extrabold text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            Terminer
          </button>
        </div>
      </div>
    </div>
  );
}
