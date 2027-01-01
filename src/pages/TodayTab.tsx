import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  BellRing,
  Check,
  Droplets,
  Flame,
  Footprints,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Dumbbell,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { DayOfWeek, PrayerId } from '../store/types';
import { computeDailyPrayerSchedule } from '../services/prayer';
import { playCountdownBeep, playSuccessChime, unlockAudio } from '../services/audio';
import { scheduleAllNotifications, triggerHaptic } from '../services/native';
import { RENFO_TOTAL_MINUTES } from '../data/workouts';

interface TodayTabProps {
  onStartStrength: () => void;
  onStartCardio: () => void;
}

const PRAYER_META: Record<PrayerId, { exercise: string; unit: 'reps' | 'sec' }> = {
  fajr: { exercise: 'Pompes', unit: 'reps' },
  dhuhr: { exercise: 'Squats', unit: 'reps' },
  asr: { exercise: 'Pompes', unit: 'reps' },
  maghrib: { exercise: 'Gainage planche', unit: 'sec' },
  isha: { exercise: 'Pompes', unit: 'reps' },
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

  // Integrated Maghrib plank mini-timer
  const plankTarget = state.profile.plankGoalSec;
  const [plankSec, setPlankSec] = useState(plankTarget);
  const [plankRunning, setPlankRunning] = useState(false);

  useEffect(() => {
    if (!plankRunning) setPlankSec(plankTarget);
  }, [plankTarget, plankRunning]);

  // Refresh clock every second for accurate countdown
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Maghrib mini-timer countdown loop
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
          <img
            src="/assets/exercises/icon.png"
            alt="NizamFit"
            className="h-10 w-10 shrink-0 rounded-2xl border border-emerald-500/25 bg-[#131A26] object-cover shadow-[0_0_16px_rgba(16,185,129,0.16)]"
          />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-50">NizamFit</h1>
            <p className="truncate text-xs capitalize text-slate-400">{formattedDate}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-amber-400">
          <Flame className="h-4 w-4 fill-amber-400/25" />
          <span className="tabular-nums text-sm font-bold">{stats.streak}</span>
          <span className="text-[11px] font-medium text-amber-300/90">j</span>
        </div>
      </header>

      {/* Rest Day Active Recovery Banner */}
      {isRestDay && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-cyan-200">Jour de récupération active</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-cyan-100/75">
                  Ton streak est protégé aujourd’hui. Marche douce, mobilité et bonne hydratation.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('success');
              markRestDayActiveRecovery();
            }}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
              todayLog.restDayActiveRecovery
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : 'border-cyan-500/30 bg-[#090D14]/60 text-cyan-300 hover:bg-cyan-500/15'
            }`}
          >
            <Check className="h-4 w-4" />
            {todayLog.restDayActiveRecovery ? 'Récupération active validée' : 'Valider une journée récupération'}
          </button>
        </motion.section>
      )}

      {/* Dynamic Evening Workout Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 shadow-lg">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-emerald-500/12 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Séance du soir · {state.profile.eveningTime}
              </span>
            </div>
            <h2 className="text-lg font-bold tracking-tight text-slate-50">
              {plannedToday === 'strength'
                ? 'Renfo Chambre Silencieux'
                : plannedToday === 'cardio'
                  ? 'Course / Marche rapide'
                  : 'Repos complet'}
            </h2>
            <p className="text-xs text-slate-400">
              {plannedToday === 'strength'
                ? `${RENFO_TOTAL_MINUTES} min · Sans sauts · Jambes, Dos & Abdos`
                : plannedToday === 'cardio'
                  ? 'Marche rapide, footing ou fractionné guidé'
                  : 'Récupère bien pour repartir fort demain'}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              plannedToday === 'strength'
                ? 'bg-emerald-500/15 text-emerald-400'
                : plannedToday === 'cardio'
                  ? 'bg-cyan-500/15 text-cyan-400'
                  : 'bg-slate-700/30 text-slate-300'
            }`}
          >
            {plannedToday === 'strength' ? (
              <Dumbbell className="h-5 w-5" />
            ) : plannedToday === 'cardio' ? (
              <Footprints className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </div>
        </div>

        <div className="relative mt-4 flex gap-2">
          {plannedToday === 'strength' && (
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                triggerHaptic('medium');
                onStartStrength();
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(16,185,129,0.28)] transition-transform active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Lancer la séance ({RENFO_TOTAL_MINUTES} min)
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
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-cyan-500 py-3.5 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(6,182,212,0.25)] transition-transform active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Démarrer le chrono cardio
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
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[#1F2A3C] bg-[#090D14] py-3 text-xs font-semibold text-slate-300 transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
            >
              Mobilité / Renfo optionnel
            </button>
          )}
        </div>
      </section>

      {/* Post-Prayer Routine Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-slate-100">
              Routine Post-Prière
            </h2>
            <p className="truncate text-xs text-slate-400">
              {state.prayerSettings.cityName} · {schedule.nextPrayer.label} dans{' '}
              <span className="tabular-nums font-semibold text-emerald-400">
                {schedule.nextPrayer.formattedCountdown}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleEnablePrayerNotifs}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors active:scale-95 ${
              state.prayerSettings.prayerNotifEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[#1F2A3C] bg-[#131A26] text-slate-300 hover:text-slate-100'
            }`}
          >
            {state.prayerSettings.prayerNotifEnabled ? (
              <BellRing className="h-3.5 w-3.5" />
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
            +15 min
          </button>
        </div>

        {notifFeedback && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            {notifFeedback}
          </div>
        )}

        {/* Daily prayer progress bar */}
        <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Progression du jour</span>
            <span className="tabular-nums font-bold text-emerald-400">
              {stats.todayPrayersCompleted} / 5 ({prayersPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#090D14]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
              initial={false}
              animate={{ width: `${prayersPct}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        {/* 5 Prayer Cards */}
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
                className={`rounded-2xl border p-3.5 transition-all ${
                  done
                    ? 'border-emerald-500/35 bg-emerald-500/[0.08]'
                    : isCurrent
                      ? 'border-emerald-400/55 bg-[#131A26] shadow-[0_0_24px_rgba(16,185,129,0.12)]'
                      : 'border-[#1F2A3C] bg-[#131A26]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePrayer(slot.id)}
                    className="flex flex-1 items-center gap-3 text-left min-w-0 active:scale-[0.99]"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
                        done
                          ? 'border-emerald-400 bg-emerald-500 text-[#090D14]'
                          : isCurrent
                            ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                            : 'border-[#1F2A3C] bg-[#090D14] text-slate-500'
                      }`}
                    >
                      <Check className={`h-5 w-5 transition-transform ${done ? 'scale-100' : 'scale-75 opacity-40'}`} strokeWidth={2.6} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold ${done ? 'text-emerald-200' : 'text-slate-100'}`}>
                          {slot.label}
                        </span>
                        <span className="tabular-nums text-xs font-medium text-slate-400">
                          {slot.formattedTime}
                        </span>
                        {isCurrent && !done && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                            En cours
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {meta.exercise} ·{' '}
                        <span className="tabular-nums font-semibold text-slate-200">
                          {target} {meta.unit}
                        </span>
                      </p>
                    </div>
                  </button>

                  {slot.id !== 'maghrib' && (
                    <button
                      type="button"
                      onClick={() => handleTogglePrayer(slot.id)}
                      className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all active:scale-95 ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-[#090D14] border border-[#1F2A3C] text-slate-200 hover:border-emerald-500/40'
                      }`}
                    >
                      {done ? 'Fait' : 'Valider'}
                    </button>
                  )}
                </div>

                {/* Integrated Maghrib Plank Mini-Timer */}
                {slot.id === 'maghrib' && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Timer className="h-4 w-4 text-amber-400" />
                      <span className="text-[11px] font-medium text-slate-400">Mini-chrono planche</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-base font-bold text-slate-50">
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-[#090D14] active:scale-90"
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2A3C] bg-[#131A26] text-slate-300 active:scale-90"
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

      {/* Hydration & Quick Volume Stats */}
      <section className="grid grid-cols-1 gap-3">
        <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Hydratation</h3>
                <p className="tabular-nums text-xs text-slate-400">
                  <span className="font-semibold text-cyan-300">
                    {(todayLog.waterMl / 1000).toFixed(2)} L
                  </span>{' '}
                  / {(state.profile.waterGoalMl / 1000).toFixed(1)} L ({waterProgress}%)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleWater(-250)}
                disabled={todayLog.waterMl <= 0}
                aria-label="Retirer 250 ml"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#090D14] text-slate-300 disabled:opacity-35 active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleWater(250)}
                className="flex h-9 items-center gap-1 rounded-xl bg-cyan-500 px-3 text-xs font-bold text-[#090D14] active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
                250 ml
              </button>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#090D14]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400"
              initial={false}
              animate={{ width: `${waterProgress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Quick Volume Summary */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
            <div className="tabular-nums text-xl font-bold text-emerald-400">{stats.todayPushups}</div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-400">Pompes</div>
          </div>
          <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
            <div className="tabular-nums text-xl font-bold text-cyan-400">{stats.todaySquats}</div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-400">Squats</div>
          </div>
          <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3 text-center">
            <div className="tabular-nums text-xl font-bold text-amber-400">{stats.todayPlankSec}s</div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-400">Gainage</div>
          </div>
        </div>
      </section>
    </div>
  );
}
