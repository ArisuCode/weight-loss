import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  Trophy,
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

function getTimeGreeting(hour: number): string {
  if (hour < 12) return 'Salam · Démarre fort';
  if (hour < 17) return 'Bon rythme · Reste régulier';
  if (hour < 21) return 'Soirée · Cap sur ta séance';
  return 'Dernière ligne droite';
}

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
  const [waterPulse, setWaterPulse] = useState(0);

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

  const greeting = getTimeGreeting(now.getHours());
  const waterProgress = Math.min(100, Math.round((todayLog.waterMl / state.profile.waterGoalMl) * 100));
  const prayersPct = Math.round((stats.todayPrayersCompleted / 5) * 100);
  const allPrayersDone = stats.todayPrayersCompleted === 5;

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
      if (state.audioSettings.beepsEnabled) {
        if (stats.todayPrayersCompleted === 4) playSuccessChime();
        else playCountdownBeep(true);
      }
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
    if (delta > 0) setWaterPulse((p) => p + 1);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Editorial Top Header */}
      <header className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-br from-emerald-400/55 to-cyan-400/45 blur-[5px]" />
            <img
              src="/assets/exercises/icon.png"
              alt="NizamFit"
              className="relative h-11 w-11 rounded-2xl border border-emerald-400/40 bg-[#090D14] object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {greeting}
            </p>
            <h1 className="truncate text-lg font-extrabold tracking-tight text-white capitalize">
              {formattedDate}
            </h1>
          </div>
        </div>

        <motion.div
          key={stats.streak}
          initial={{ scale: 0.92 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-amber-400/45 bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-3.5 py-1.5 text-amber-300 shadow-[0_0_22px_-4px_rgba(245,158,11,0.35)]"
        >
          <Flame className="h-4 w-4 fill-amber-400/50 text-amber-400" />
          <span className="tabular-nums text-sm font-extrabold">{stats.streak}</span>
          <span className="text-[11px] font-semibold text-amber-200/90">j</span>
        </motion.div>
      </header>

      {/* Live 5-Prayer Rhythm Strip (Interactive Timeline) */}
      <section className="card-oled bg-athletic-dots relative overflow-hidden rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-extrabold tracking-tight text-white">
                {allPrayersDone ? '5/5 · Journée parfaite !' : `Prochaine : ${schedule.nextPrayer.label}`}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {state.prayerSettings.cityName} · dans{' '}
              <span className="tabular-nums font-bold text-cyan-300">
                {schedule.nextPrayer.formattedCountdown}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleEnablePrayerNotifs}
            aria-label="Activer rappels post-prière +15 min"
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
              state.prayerSettings.prayerNotifEnabled
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                : 'border-[#26344A] bg-[#0B101A]/90 text-slate-300'
            }`}
          >
            {state.prayerSettings.prayerNotifEnabled ? (
              <BellRing className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
            +15m
          </button>
        </div>

        {/* Connected 5-node timeline */}
        <div className="relative pt-1">
          <div className="absolute left-4 right-4 top-[19px] h-[2px] bg-[#1F2A3C]" />
          <motion.div
            className="absolute left-4 top-[19px] h-[2px] bg-gradient-to-r from-emerald-400 to-cyan-400"
            initial={false}
            animate={{ width: `calc(${Math.max(0, (stats.todayPrayersCompleted / 5) * 100)}% - 32px)` }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          />
          <div className="relative grid grid-cols-5 gap-1">
            {schedule.slots.map((slot) => {
              const done = todayLog.prayers[slot.id];
              const isCurrent = slot.status === 'current';
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleTogglePrayer(slot.id)}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <motion.div
                    animate={{ scale: done ? [1, 1.18, 1] : 1 }}
                    transition={{ duration: 0.28 }}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-extrabold transition-colors ${
                      done
                        ? 'border-emerald-300 bg-emerald-400 text-[#061018] shadow-[0_0_14px_rgba(16,185,129,0.65)]'
                        : isCurrent
                          ? 'border-emerald-400 bg-[#0F1B2B] text-emerald-300 ring-4 ring-emerald-500/20'
                          : 'border-[#273549] bg-[#0B111C] text-slate-500'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : slot.label.slice(0, 1)}
                  </motion.div>
                  <span
                    className={`text-[10px] font-bold ${
                      done ? 'text-emerald-300' : isCurrent ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    {slot.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          {allPrayersDone && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 py-2 text-xs font-extrabold text-emerald-200"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              Toutes tes routines post-prière sont validées !
            </motion.div>
          )}
        </AnimatePresence>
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
                Ton streak est protégé aujourd’hui. Marche douce, mobilité et bonne hydratation.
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
      <motion.section
        whileTap={{ scale: 0.99 }}
        className={`relative overflow-hidden rounded-3xl p-4 ${
          plannedToday === 'cardio' ? 'card-hero-cyan' : 'card-hero-emerald'
        }`}
      >
        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                plannedToday === 'cardio'
                  ? 'bg-cyan-400/20 text-cyan-200'
                  : 'bg-emerald-400/20 text-emerald-200'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Séance du soir · {state.profile.eveningTime}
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
                  ? 'Carte GPS en direct, distance & allure'
                  : 'Recharge tes réserves pour demain'}
            </p>
          </div>

          {plannedToday === 'strength' ? (
            <ExerciseVisual
              visualKey="superman_pull"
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
              Démarrer la course (GPS + Carte)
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
      </motion.section>

      {/* Post-Prayer Routine Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-extrabold tracking-tight text-white">Routines Post-Prière</h2>
          </div>
          <span className="tabular-nums rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
            {stats.todayPrayersCompleted}/5 · {prayersPct}%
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
              <motion.div
                layout
                key={slot.id}
                className={`rounded-2xl p-3 transition-all ${
                  done
                    ? 'border border-emerald-400/35 bg-gradient-to-r from-emerald-500/[0.13] to-[#101826]'
                    : isCurrent
                      ? 'border border-emerald-400/65 bg-gradient-to-r from-[#17283A] to-[#101826] shadow-[0_0_28px_-6px_rgba(16,185,129,0.4)]'
                      : 'card-oled'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePrayer(slot.id)}
                    className="flex flex-1 items-center gap-3 text-left min-w-0 active:scale-[0.98] transition-transform"
                  >
                    <div className="relative shrink-0">
                      <ExerciseVisual visualKey={meta.visual} alt={meta.exercise} size="xs" />
                      {done && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                          className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-[#061018] shadow-md"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </motion.div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-sm font-extrabold ${done ? 'text-emerald-200' : 'text-white'}`}>
                          {slot.label}
                        </span>
                        <span className="tabular-nums rounded-md bg-[#090D14]/85 px-1.5 py-0.5 text-[11px] font-semibold text-slate-300">
                          {slot.formattedTime}
                        </span>
                        {isCurrent && !done && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Actif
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
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all active:scale-92 ${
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
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Liquid Wave Hydration Card + Asymmetric Athletic Bento */}
      <section className="space-y-3">
        <div className="card-oled relative overflow-hidden rounded-3xl p-4">
          {/* Animated liquid water background fill */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-cyan-500/24 via-cyan-400/12 to-transparent"
            initial={false}
            animate={{ height: `${Math.max(6, waterProgress)}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          >
            <div className="anim-liquid h-2 w-[120%] -translate-y-1 rounded-full bg-cyan-400/30 blur-[3px]" />
          </motion.div>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/18 text-cyan-300">
                <Droplets className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Hydratation · {waterProgress}%
                </div>
                <motion.div
                  key={waterPulse}
                  initial={{ scale: 0.94 }}
                  animate={{ scale: 1 }}
                  className="tabular-nums text-2xl font-extrabold leading-tight text-white"
                >
                  {(todayLog.waterMl / 1000).toFixed(2)}
                  <span className="text-xs font-semibold text-slate-400">
                    {' '}
                    / {(state.profile.waterGoalMl / 1000).toFixed(1)} L
                  </span>
                </motion.div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleWater(-250)}
                disabled={todayLog.waterMl <= 0}
                aria-label="Retirer 250 ml"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#26344A] bg-[#090D14]/85 text-slate-300 disabled:opacity-35 active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleWater(250)}
                className="btn-cyan-glow flex h-10 items-center gap-1 rounded-xl px-3.5 text-xs font-extrabold active:scale-92"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                250 ml
              </button>
            </div>
          </div>
        </div>

        {/* Asymmetric Athletic Volume Bento */}
        <div className="grid grid-cols-12 gap-2.5">
          <div className="card-oled col-span-5 rounded-2xl p-3.5 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Pompes
            </span>
            <div className="tabular-nums mt-1 text-3xl font-black tracking-tight text-white">
              {stats.todayPushups}
            </div>
            <span className="text-[10px] text-slate-400">Aujourd’hui</span>
          </div>
          <div className="card-oled col-span-4 rounded-2xl p-3.5 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              Squats
            </span>
            <div className="tabular-nums mt-1 text-2xl font-black tracking-tight text-white">
              {stats.todaySquats}
            </div>
            <span className="text-[10px] text-slate-400">Reps</span>
          </div>
          <div className="card-oled col-span-3 rounded-2xl p-3.5 flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Planche
            </span>
            <div className="tabular-nums mt-1 text-2xl font-black tracking-tight text-white">
              {stats.todayPlankSec}
              <span className="text-xs font-bold text-slate-400">s</span>
            </div>
            <span className="text-[10px] text-slate-400">Gainage</span>
          </div>
        </div>
      </section>

      {guideKey && <ExerciseGuideModal visualKey={guideKey} onClose={() => setGuideKey(null)} />}
    </div>
  );
}
