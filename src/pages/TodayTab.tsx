import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  BellRing,
  Check,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  HelpCircle,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { DayOfWeek, PrayerId } from '../store/types';
import { computeDailyPrayerSchedule } from '../services/prayer';
import { playCountdownBeep, playSuccessChime, unlockAudio } from '../services/audio';
import { scheduleAllNotifications, triggerHaptic } from '../services/native';
import { RENFO_TOTAL_MINUTES, type ExerciseVisualKey } from '../data/workouts';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';

interface TodayTabProps {
  onStartStrength: () => void;
  onStartCardio: () => void;
}

const PRAYER_META: Record<PrayerId, { exercise: string; unit: 'reps' | 'sec'; visual: ExerciseVisualKey }> = {
  fajr: { exercise: 'Pompes', unit: 'reps', visual: 'pushup' },
  dhuhr: { exercise: 'Squats', unit: 'reps', visual: 'squat' },
  asr: { exercise: 'Pompes', unit: 'reps', visual: 'pushup' },
  maghrib: { exercise: 'Gainage planche', unit: 'sec', visual: 'plank' },
  isha: { exercise: 'Pompes', unit: 'reps', visual: 'pushup' },
};

export function TodayTab({ onStartStrength, onStartCardio }: TodayTabProps) {
  const {
    state,
    todayLog,
    stats,
    togglePrayer,
    markRestDayActiveRecovery,
    addWater,
    updatePrayerSettings,
  } = useAppStore();

  const [now, setNow] = useState<Date>(() => new Date());
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [guideKey, setGuideKey] = useState<ExerciseVisualKey | null>(null);

  const plankTarget = state.profile.plankGoalSec;
  const [plankSec, setPlankSec] = useState(plankTarget);
  const [plankRunning, setPlankRunning] = useState(false);

  useEffect(() => {
    if (!plankRunning) setPlankSec(plankTarget);
  }, [plankTarget, plankRunning]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!plankRunning) return;
    const id = window.setInterval(() => {
      setPlankSec((prev) => {
        const next = prev - 1;
        if (next > 0 && next <= 3 && state.audioSettings.beepsEnabled) {
          playCountdownBeep(false);
          triggerHaptic('light');
        }
        if (next <= 0) {
          setPlankRunning(false);
          if (state.audioSettings.beepsEnabled) playSuccessChime();
          triggerHaptic('success');
          if (!todayLog.prayers.maghrib) {
            togglePrayer('maghrib', plankTarget);
          }
          return plankTarget;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [plankRunning, plankTarget, state.audioSettings.beepsEnabled, todayLog.prayers.maghrib, togglePrayer]);

  const schedule = useMemo(
    () => computeDailyPrayerSchedule(state.prayerSettings, now),
    [state.prayerSettings, now],
  );

  const dayOfWeek = now.getDay() as DayOfWeek;
  const plannedToday = state.weeklySchedule[dayOfWeek];
  const isRestDay = plannedToday === 'rest' || dayOfWeek === state.profile.restDay;

  const formattedDate = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const waterProgress = Math.min(100, Math.round((todayLog.waterMl / state.profile.waterGoalMl) * 100));
  const prayersPct = Math.round((stats.todayPrayersCompleted / 5) * 100);

  // Mini SVG ring geometry for hero score
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - prayersPct / 100);

  const handleTogglePrayer = (id: PrayerId) => {
    unlockAudio();
    const wasDone = todayLog.prayers[id];
    const target =
      id === 'dhuhr'
        ? state.profile.squatGoal
        : id === 'maghrib'
          ? state.profile.plankGoalSec
          : state.profile.pushupGoal;
    togglePrayer(id, target);
    if (!wasDone) {
      triggerHaptic('success');
      if (state.audioSettings.beepsEnabled) playCountdownBeep(true);
    } else {
      triggerHaptic('light');
    }
  };

  const handleEnablePrayerNotifs = async () => {
    triggerHaptic('medium');
    const nextEnabled = !state.prayerSettings.prayerNotifEnabled;
    updatePrayerSettings({ prayerNotifEnabled: nextEnabled });
    const nextState = {
      ...state,
      prayerSettings: { ...state.prayerSettings, prayerNotifEnabled: nextEnabled },
    };
    const res = await scheduleAllNotifications(nextState);
    setNotifFeedback(res.message);
    window.setTimeout(() => setNotifFeedback(null), 4000);
  };

  const handleWater = (delta: number) => {
    triggerHaptic(delta > 0 ? 'medium' : 'light');
    addWater(delta);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Top Header */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-br from-emerald-400/50 to-cyan-400/40 blur-[5px]" />
            <img
              src="/assets/exercises/icon.png"
              alt="NizamFit"
              className="relative h-11 w-11 rounded-2xl border border-emerald-400/40 bg-[#090D14] object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-white">NizamFit</h1>
            <p className="truncate text-xs font-medium capitalize text-slate-400">{formattedDate}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-amber-400/10 px-3.5 py-1.5 text-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.18)]">
          <Flame className="h-4 w-4 fill-amber-400/40 text-amber-400" />
          <span className="tabular-nums text-sm font-extrabold">{stats.streak}</span>
          <span className="text-[11px] font-semibold text-amber-200/90">jours</span>
        </div>
      </header>

      {/* Daily Discipline Overview Strip (Ring + Live Counters) */}
      <section className="card-oled flex items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg width="64" height="64" className="-rotate-90">
              <circle cx="32" cy="32" r={ringR} fill="none" stroke="#182233" strokeWidth="6" />
              <circle
                cx="32"
                cy="32"
                r={ringR}
                fill="none"
                stroke="url(#todayRingGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 0.4s ease' }}
              />
              <defs>
                <linearGradient id="todayRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-base font-extrabold text-white">
                {stats.todayPrayersCompleted}/5
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Objectif du jour
            </div>
            <div className="mt-0.5 text-sm font-bold text-slate-100">
              {stats.todayPrayersCompleted === 5
                ? 'Routine complète validée !'
                : `Prochaine : ${schedule.nextPrayer.label}`}
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
              <span>{state.prayerSettings.cityName}</span>
              <span>•</span>
              <span className="tabular-nums font-semibold text-cyan-300">
                dans {schedule.nextPrayer.formattedCountdown}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleEnablePrayerNotifs}
          aria-label="Activer rappels post-prière +15 min"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-90 ${
            state.prayerSettings.prayerNotifEnabled
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.25)]'
              : 'border-[#26344A] bg-[#0B101A] text-slate-400 hover:text-slate-100'
          }`}
        >
          {state.prayerSettings.prayerNotifEnabled ? (
            <BellRing className="h-4 w-4" />
          ) : (
            <Bell className="h-4 w-4" />
          )}
        </button>
      </section>

      {notifFeedback && (
        <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
          {notifFeedback}
        </div>
      )}

      {/* Rest Day Active Recovery Banner */}
      {isRestDay && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-hero-cyan rounded-3xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/20 text-cyan-300">
              <Moon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-cyan-100">Jour de récupération active</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-cyan-100/75">
                Ton streak reste intact aujourd’hui. Marche douce, mobilité et hydratation.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('success');
              markRestDayActiveRecovery();
            }}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition-colors ${
              todayLog.restDayActiveRecovery
                ? 'border-cyan-300/60 bg-cyan-400/20 text-cyan-100'
                : 'border-cyan-400/30 bg-[#090D14]/65 text-cyan-200'
            }`}
          >
            <Check className="h-4 w-4" />
            {todayLog.restDayActiveRecovery ? 'Récupération validée' : 'Valider ma récupération'}
          </button>
        </motion.section>
      )}

      {/* Flagship Evening Workout Spotlight Card */}
      <section
        className={`relative overflow-hidden rounded-3xl p-4 ${
          plannedToday === 'cardio' ? 'card-hero-cyan' : 'card-hero-emerald'
        }`}
      >
        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                plannedToday === 'cardio'
                  ? 'bg-cyan-400/20 text-cyan-200'
                  : 'bg-emerald-400/20 text-emerald-200'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Ce soir · {state.profile.eveningTime}
            </span>
            <h2 className="text-xl font-extrabold leading-tight tracking-tight text-white">
              {plannedToday === 'strength'
                ? 'Renfo Chambre'
                : plannedToday === 'cardio'
                  ? 'Cardio / Course'
                  : 'Repos Complet'}
            </h2>
            <p className="text-xs leading-snug text-slate-300/90">
              {plannedToday === 'strength'
                ? `${RENFO_TOTAL_MINUTES} min · Silencieux · Jambes, Dos & Abdos`
                : plannedToday === 'cardio'
                  ? 'Marche rapide, footing ou fractionné guidé'
                  : 'Recharge tes réserves pour demain'}
            </p>
          </div>

          {plannedToday === 'strength' ? (
            <ExerciseVisual
              visualKey="bulgarian_squat"
              alt="Renfo Chambre"
              size="sm"
              className="shrink-0"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-[#090D14]/80 text-cyan-300">
              {plannedToday === 'cardio' ? <Footprints className="h-7 w-7" /> : <Moon className="h-7 w-7" />}
            </div>
          )}
        </div>

        <div className="relative mt-4">
          {plannedToday === 'strength' && (
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerHaptic('medium');
                onStartStrength();
              }}
              className="btn-emerald-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold tracking-tight transition-transform active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Lancer la séance ({RENFO_TOTAL_MINUTES} min)
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          {plannedToday === 'cardio' && (
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerHaptic('medium');
                onStartCardio();
              }}
              className="btn-cyan-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold tracking-tight transition-transform active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Démarrer le chrono cardio
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          {plannedToday === 'rest' && (
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerHaptic('light');
                onStartStrength();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#090D14]/70 py-3 text-xs font-bold text-slate-200 transition-colors hover:border-emerald-400/40"
            >
              Séance mobilité / renfo optionnelle
            </button>
          )}
        </div>
      </section>

      {/* Post-Prayer Routine Cards with Exercise Visuals */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-extrabold tracking-tight text-white">Routine Post-Prière</h2>
          </div>
          <span className="tabular-nums rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            {prayersPct}%
          </span>
        </div>

        <div className="space-y-2.5">
          {schedule.slots.map((slot) => {
            const done = todayLog.prayers[slot.id];
            const isCurrent = slot.status === 'current';
            const meta = PRAYER_META[slot.id];
            const target =
              slot.id === 'dhuhr'
                ? state.profile.squatGoal
                : slot.id === 'maghrib'
                  ? state.profile.plankGoalSec
                  : state.profile.pushupGoal;

            return (
              <div
                key={slot.id}
                className={`rounded-2xl p-3 transition-all ${
                  done
                    ? 'border border-emerald-400/35 bg-gradient-to-r from-emerald-500/[0.12] to-[#111926]'
                    : isCurrent
                      ? 'border border-emerald-400/60 bg-gradient-to-r from-[#162638] to-[#111826] shadow-[0_0_26px_-6px_rgba(16,185,129,0.35)]'
                      : 'card-oled'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePrayer(slot.id)}
                    className="flex flex-1 items-center gap-3 text-left min-w-0 active:scale-[0.99]"
                  >
                    <div className="relative shrink-0">
                      <ExerciseVisual visualKey={meta.visual} alt={meta.exercise} size="xs" />
                      {done && (
                        <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[#061018] shadow-md">
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-extrabold ${done ? 'text-emerald-200' : 'text-white'}`}>
                          {slot.label}
                        </span>
                        <span className="tabular-nums rounded-md bg-[#090D14]/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-300">
                          {slot.formattedTime}
                        </span>
                        {isCurrent && !done && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            En cours
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {meta.exercise} ·{' '}
                        <span className="tabular-nums font-bold text-slate-100">
                          {target} {meta.unit}
                        </span>
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setGuideKey(meta.visual);
                      }}
                      aria-label={`Comment faire : ${meta.exercise}`}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#243247] bg-[#090D14]/80 text-slate-400 hover:text-cyan-300 active:scale-90"
                    >
                      <HelpCircle className="h-4 w-4" />
                    </button>
                    {slot.id !== 'maghrib' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePrayer(slot.id)}
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all active:scale-95 ${
                          done
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : isCurrent
                              ? 'btn-emerald-glow'
                              : 'border border-[#26344A] bg-[#0B101A] text-slate-200 hover:border-emerald-400/40'
                        }`}
                      >
                        {done ? 'Fait ✓' : 'Valider'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Integrated Maghrib Plank Mini-Timer */}
                {slot.id === 'maghrib' && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#243247] bg-[#090D14]/90 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Timer className="h-4 w-4 text-amber-400" />
                      <span className="text-[11px] font-semibold text-slate-300">Mini-chrono planche</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-lg font-extrabold text-white">
                        {plankSec}s
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          triggerHaptic('light');
                          setPlankRunning((r) => !r);
                        }}
                        aria-label={plankRunning ? 'Pause chrono planche' : 'Démarrer chrono planche'}
                        className="btn-emerald-glow flex h-8 w-8 items-center justify-center rounded-lg active:scale-90"
                      >
                        {plankRunning ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlankRunning(false);
                          setPlankSec(plankTarget);
                          triggerHaptic('light');
                        }}
                        aria-label="Réinitialiser chrono planche"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#26344A] bg-[#131A26] text-slate-300 active:scale-90"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Hydration & Daily Volume Stats */}
      <section className="space-y-3">
        <div className="card-oled rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-white">Hydratation</h3>
                <p className="tabular-nums text-xs text-slate-400">
                  <span className="font-bold text-cyan-300">
                    {(todayLog.waterMl / 1000).toFixed(2)} L
                  </span>{' '}
                  / {(state.profile.waterGoalMl / 1000).toFixed(1)} L · {waterProgress}%
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleWater(-250)}
                disabled={todayLog.waterMl <= 0}
                aria-label="Retirer 250 ml"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#26344A] bg-[#090D14] text-slate-300 disabled:opacity-35 active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleWater(250)}
                className="btn-cyan-glow flex h-9 items-center gap-1 rounded-xl px-3.5 text-xs font-extrabold active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                250 ml
              </button>
            </div>
          </div>
          <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#090D14]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 shadow-[0_0_12px_rgba(6,182,212,0.5)]"
              initial={false}
              animate={{ width: `${waterProgress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-2xl font-extrabold text-emerald-400">{stats.todayPushups}</div>
            <div className="mt-0.5 text-[11px] font-semibold text-slate-400">Pompes</div>
          </div>
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-2xl font-extrabold text-cyan-400">{stats.todaySquats}</div>
            <div className="mt-0.5 text-[11px] font-semibold text-slate-400">Squats</div>
          </div>
          <div className="card-oled rounded-2xl p-3 text-center">
            <div className="tabular-nums text-2xl font-extrabold text-amber-400">{stats.todayPlankSec}s</div>
            <div className="mt-0.5 text-[11px] font-semibold text-slate-400">Gainage</div>
          </div>
        </div>
      </section>
      {guideKey && <ExerciseGuideModal visualKey={guideKey} onClose={() => setGuideKey(null)} />}
    </div>
  );
}
