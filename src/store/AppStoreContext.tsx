import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  AppState,
  DailyLog,
  DayOfWeek,
  DifficultyRating,
  MeasurementEntry,
  PlannedSessionType,
  PrayerId,
  PrayerSettings,
  UserProfile,
  WorkoutSessionRecord,
} from './types';
import {
  addDays,
  createEmptyDailyLog,
  loadState,
  parseLocalDateKey,
  resetState,
  saveState,
  toLocalDateKey,
} from './storage';
import { PROGRESSIVE_EXERCISE_IDS } from '../data/workouts';

export interface HeatmapDay {
  date: string;
  level: 0 | 1 | 2 | 3 | 4; // 0 empty, 1..4 intensity
  isRestDay: boolean;
  prayersCount: number;
  hasWorkout: boolean;
  label: string;
}

export interface DerivedStats {
  streak: number;
  todayPrayersCompleted: number;
  todayPushups: number;
  todaySquats: number;
  todayPlankSec: number;
  weeklyPushups: number;
  monthlyPushups: number;
  totalWorkouts: number;
  weeklyWorkouts: number;
  latestWeightKg: number | null;
  latestWaistCm: number | null;
  weightDelta30d: number | null;
  waistDelta30d: number | null;
  heatmapDays: HeatmapDay[];
}

interface AppStoreContextValue {
  state: AppState;
  todayKey: string;
  todayLog: DailyLog;
  stats: DerivedStats;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePrayerSettings: (patch: Partial<PrayerSettings>) => void;
  updateScheduleDay: (day: DayOfWeek, type: PlannedSessionType) => void;
  updateAudioSettings: (patch: Partial<AppState['audioSettings']>) => void;
  togglePrayer: (prayerId: PrayerId, repsValue?: number) => void;
  markRestDayActiveRecovery: () => void;
  addWater: (deltaMl: number) => void;
  setMorningSugar: (spoons: number) => void;
  toggleNutritionCheck: (field: 'familyLunchControlled' | 'zeroSugaryDrinks' | 'lightProteinDinner') => void;
  recordWorkout: (
    session: Omit<WorkoutSessionRecord, 'id' | 'date' | 'completedAt'>,
    applyProgressiveOverload?: boolean,
  ) => void;
  addMeasurement: (entry: { date?: string; weightKg?: number; waistCm?: number }) => void;
  deleteMeasurement: (id: string) => void;
  replaceFullState: (next: AppState) => void;
  resetAllData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function countCompletedPrayers(log?: DailyLog): number {
  if (!log) return 0;
  return Object.values(log.prayers).filter(Boolean).length;
}

function getPushupsForLog(log?: DailyLog): number {
  if (!log) return 0;
  return (log.prayerReps.fajr || 0) + (log.prayerReps.asr || 0) + (log.prayerReps.isha || 0);
}

function computeDerivedStats(state: AppState, todayKey: string): DerivedStats {
  const today = parseLocalDateKey(todayKey);
  const todayLog = state.dailyLogs[todayKey];

  const workoutsByDate = new Map<string, WorkoutSessionRecord[]>();
  for (const w of state.workoutHistory) {
    const arr = workoutsByDate.get(w.date) ?? [];
    arr.push(w);
    workoutsByDate.set(w.date, arr);
  }

  const isDayActive = (dateKey: string, d: Date): boolean => {
    const log = state.dailyLogs[dateKey];
    const hasPrayer = countCompletedPrayers(log) > 0;
    const hasWorkout = (workoutsByDate.get(dateKey)?.length ?? 0) > 0;
    const isRest = state.weeklySchedule[d.getDay() as DayOfWeek] === 'rest' || d.getDay() === state.profile.restDay;
    return hasPrayer || hasWorkout || isRest || Boolean(log?.restDayActiveRecovery);
  };

  // Compute streak walking backwards from today (skip today if nothing logged yet so streak doesn't flash 0 every morning)
  let streak = 0;
  const todayHasActivity =
    countCompletedPrayers(todayLog) > 0 || (workoutsByDate.get(todayKey)?.length ?? 0) > 0;
  const startOffset = todayHasActivity ? 0 : -1;

  for (let i = startOffset; i >= -365; i--) {
    const d = addDays(today, i);
    const key = toLocalDateKey(d);
    const log = state.dailyLogs[key];
    const hasRealActivity =
      countCompletedPrayers(log) > 0 || (workoutsByDate.get(key)?.length ?? 0) > 0 || Boolean(log?.restDayActiveRecovery);
    const isRest = state.weeklySchedule[d.getDay() as DayOfWeek] === 'rest' || d.getDay() === state.profile.restDay;

    if (hasRealActivity) {
      streak++;
    } else if (isRest) {
      // Rest day protects the streak without breaking it (count only if an active day exists earlier)
      if (i === 0 && !todayHasActivity) continue;
      const prevKey = toLocalDateKey(addDays(d, -1));
      const prevDate = addDays(d, -1);
      if (isDayActive(prevKey, prevDate)) {
        // Protected rest day keeps chain alive
        continue;
      }
      break;
    } else {
      break;
    }
  }

  // Weekly & monthly pushups
  let weeklyPushups = 0;
  let monthlyPushups = 0;
  let weeklyWorkouts = 0;

  for (let i = 0; i < 30; i++) {
    const d = addDays(today, -i);
    const key = toLocalDateKey(d);
    const p = getPushupsForLog(state.dailyLogs[key]);
    monthlyPushups += p;
    if (i < 7) {
      weeklyPushups += p;
      weeklyWorkouts += workoutsByDate.get(key)?.length ?? 0;
    }
  }

  // Measurements & 30-day deltas
  const weightEntries = state.measurements
    .filter((m) => typeof m.weightKg === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));
  const waistEntries = state.measurements
    .filter((m) => typeof m.waistCm === 'number')
    .sort((a, b) => a.date.localeCompare(b.date));

  const latestWeightKg = weightEntries.length > 0 ? (weightEntries[weightEntries.length - 1].weightKg ?? null) : null;
  const latestWaistCm = waistEntries.length > 0 ? (waistEntries[waistEntries.length - 1].waistCm ?? null) : null;

  const cutoff30 = toLocalDateKey(addDays(today, -30));
  const baseWeight = weightEntries.find((m) => m.date >= cutoff30) ?? weightEntries[0];
  const baseWaist = waistEntries.find((m) => m.date >= cutoff30) ?? waistEntries[0];

  const weightDelta30d =
    weightEntries.length >= 2 && latestWeightKg !== null && baseWeight?.weightKg !== undefined
      ? Number((latestWeightKg - baseWeight.weightKg).toFixed(1))
      : null;

  const waistDelta30d =
    waistEntries.length >= 2 && latestWaistCm !== null && baseWaist?.waistCm !== undefined
      ? Number((latestWaistCm - baseWaist.waistCm).toFixed(1))
      : null;

  // Heatmap 12 weeks (84 days ending today)
  const heatmapDays: HeatmapDay[] = [];
  for (let i = 83; i >= 0; i--) {
    const d = addDays(today, -i);
    const key = toLocalDateKey(d);
    const log = state.dailyLogs[key];
    const prayersCount = countCompletedPrayers(log);
    const hasWorkout = (workoutsByDate.get(key)?.length ?? 0) > 0;
    const isRestDay = state.weeklySchedule[d.getDay() as DayOfWeek] === 'rest' || d.getDay() === state.profile.restDay;

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    const score = prayersCount + (hasWorkout ? 3 : 0);
    if (score >= 7) level = 4;
    else if (score >= 5) level = 3;
    else if (score >= 3) level = 2;
    else if (score >= 1) level = 1;

    const label = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    heatmapDays.push({
      date: key,
      level,
      isRestDay,
      prayersCount,
      hasWorkout,
      label,
    });
  }

  return {
    streak,
    todayPrayersCompleted: countCompletedPrayers(todayLog),
    todayPushups: getPushupsForLog(todayLog),
    todaySquats: todayLog?.prayerReps.dhuhr || 0,
    todayPlankSec: todayLog?.prayerReps.maghrib || 0,
    weeklyPushups,
    monthlyPushups,
    totalWorkouts: state.workoutHistory.length,
    weeklyWorkouts,
    latestWeightKg,
    latestWaistCm,
    weightDelta30d,
    waistDelta30d,
    heatmapDays,
  };
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [todayKey, setTodayKey] = useState<string>(() => toLocalDateKey());

  // Persist to localStorage whenever state changes
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Keep todayKey accurate across midnight
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = toLocalDateKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const ensureLog = (prev: AppState, dateKey: string): DailyLog => {
    return prev.dailyLogs[dateKey] ?? createEmptyDailyLog(dateKey, Math.min(3, Math.max(0, prev.profile.sugarTarget + 1)));
  };

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      const nextProfile = { ...prev.profile, ...patch };
      const nextSchedule = { ...prev.weeklySchedule };
      if (patch.restDay !== undefined && patch.restDay !== prev.profile.restDay) {
        if (nextSchedule[prev.profile.restDay] === 'rest') {
          nextSchedule[prev.profile.restDay] = 'cardio';
        }
        nextSchedule[patch.restDay] = 'rest';
      }
      return { ...prev, profile: nextProfile, weeklySchedule: nextSchedule };
    });
  }, []);

  const updatePrayerSettings = useCallback((patch: Partial<PrayerSettings>) => {
    setState((prev) => ({
      ...prev,
      prayerSettings: { ...prev.prayerSettings, ...patch },
    }));
  }, []);

  const updateScheduleDay = useCallback((day: DayOfWeek, type: PlannedSessionType) => {
    setState((prev) => ({
      ...prev,
      weeklySchedule: { ...prev.weeklySchedule, [day]: type },
    }));
  }, []);

  const updateAudioSettings = useCallback((patch: Partial<AppState['audioSettings']>) => {
    setState((prev) => ({
      ...prev,
      audioSettings: { ...prev.audioSettings, ...patch },
    }));
  }, []);

  const togglePrayer = useCallback(
    (prayerId: PrayerId, repsValue?: number) => {
      setState((prev) => {
        const log = ensureLog(prev, todayKey);
        const nextChecked = !log.prayers[prayerId];
        const defaultTarget =
          prayerId === 'dhuhr'
            ? prev.profile.squatGoal
            : prayerId === 'maghrib'
              ? prev.profile.plankGoalSec
              : prev.profile.pushupGoal;
        const nextReps = nextChecked ? (repsValue ?? defaultTarget) : 0;

        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [todayKey]: {
              ...log,
              prayers: { ...log.prayers, [prayerId]: nextChecked },
              prayerReps: { ...log.prayerReps, [prayerId]: nextReps },
            },
          },
        };
      });
    },
    [todayKey],
  );

  const markRestDayActiveRecovery = useCallback(() => {
    setState((prev) => {
      const log = ensureLog(prev, todayKey);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayKey]: {
            ...log,
            restDayActiveRecovery: !log.restDayActiveRecovery,
          },
        },
      };
    });
  }, [todayKey]);

  const addWater = useCallback(
    (deltaMl: number) => {
      setState((prev) => {
        const log = ensureLog(prev, todayKey);
        const nextWater = Math.max(0, Math.min(8000, log.waterMl + deltaMl));
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [todayKey]: { ...log, waterMl: nextWater },
          },
        };
      });
    },
    [todayKey],
  );

  const setMorningSugar = useCallback(
    (spoons: number) => {
      setState((prev) => {
        const log = ensureLog(prev, todayKey);
        const clamped = Math.max(0, Math.min(8, Math.round(spoons)));
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [todayKey]: {
              ...log,
              nutrition: { ...log.nutrition, morningSugarSpoons: clamped },
            },
          },
        };
      });
    },
    [todayKey],
  );

  const toggleNutritionCheck = useCallback(
    (field: 'familyLunchControlled' | 'zeroSugaryDrinks' | 'lightProteinDinner') => {
      setState((prev) => {
        const log = ensureLog(prev, todayKey);
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [todayKey]: {
              ...log,
              nutrition: { ...log.nutrition, [field]: !log.nutrition[field] },
            },
          },
        };
      });
    },
    [todayKey],
  );

  const recordWorkout = useCallback(
    (
      session: Omit<WorkoutSessionRecord, 'id' | 'date' | 'completedAt'>,
      applyProgressiveOverload = false,
    ) => {
      setState((prev) => {
        const now = new Date();
        const record: WorkoutSessionRecord = {
          ...session,
          id: `w-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
          date: todayKey,
          completedAt: now.toISOString(),
        };

        const nextOverrides = { ...prev.progressionOverrides };
        if (session.type === 'strength') {
          const addedW = session.addedWeightKg ?? 0;
          if (addedW > 0) {
            nextOverrides._global = {
              ...(nextOverrides._global ?? {}),
              lastAddedWeightKg: addedW,
              updatedAt: now.toISOString(),
            };
          }
          if (applyProgressiveOverload && session.difficulty === ('easy' as DifficultyRating)) {
            PROGRESSIVE_EXERCISE_IDS.forEach((exId) => {
              const curr = nextOverrides[exId] ?? {};
              if (exId === 'plank') {
                nextOverrides[exId] = {
                  ...curr,
                  bonusSec: Math.min(90, (curr.bonusSec ?? 0) + 5),
                  updatedAt: now.toISOString(),
                };
              } else {
                nextOverrides[exId] = {
                  ...curr,
                  bonusReps: Math.min(20, (curr.bonusReps ?? 0) + 2),
                  updatedAt: now.toISOString(),
                };
              }
            });
          }
        }

        return {
          ...prev,
          workoutHistory: [record, ...prev.workoutHistory].slice(0, 500),
          progressionOverrides: nextOverrides,
        };
      });
    },
    [todayKey],
  );

  const addMeasurement = useCallback(
    (entry: { date?: string; weightKg?: number; waistCm?: number }) => {
      setState((prev) => {
        const dateKey = entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) ? entry.date : todayKey;
        const cleanWeight =
          typeof entry.weightKg === 'number' && Number.isFinite(entry.weightKg) && entry.weightKg > 20 && entry.weightKg < 300
            ? Number(entry.weightKg.toFixed(1))
            : undefined;
        const cleanWaist =
          typeof entry.waistCm === 'number' && Number.isFinite(entry.waistCm) && entry.waistCm > 40 && entry.waistCm < 220
            ? Number(entry.waistCm.toFixed(1))
            : undefined;

        if (cleanWeight === undefined && cleanWaist === undefined) return prev;

        const existingIdx = prev.measurements.findIndex((m) => m.date === dateKey);
        let nextMeasurements: MeasurementEntry[];
        if (existingIdx >= 0) {
          nextMeasurements = prev.measurements.map((m, i) =>
            i === existingIdx
              ? {
                  ...m,
                  weightKg: cleanWeight ?? m.weightKg,
                  waistCm: cleanWaist ?? m.waistCm,
                }
              : m,
          );
        } else {
          nextMeasurements = [
            ...prev.measurements,
            {
              id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              date: dateKey,
              weightKg: cleanWeight,
              waistCm: cleanWaist,
            },
          ];
        }

        nextMeasurements.sort((a, b) => a.date.localeCompare(b.date));
        return { ...prev, measurements: nextMeasurements };
      });
    },
    [todayKey],
  );

  const deleteMeasurement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((m) => m.id !== id),
    }));
  }, []);

  const replaceFullState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = resetState();
    setState(fresh);
  }, []);

  const todayLog = useMemo(
    () => state.dailyLogs[todayKey] ?? createEmptyDailyLog(todayKey, Math.min(3, Math.max(0, state.profile.sugarTarget + 1))),
    [state.dailyLogs, state.profile.sugarTarget, todayKey],
  );

  const stats = useMemo(() => computeDerivedStats(state, todayKey), [state, todayKey]);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      state,
      todayKey,
      todayLog,
      stats,
      updateProfile,
      updatePrayerSettings,
      updateScheduleDay,
      updateAudioSettings,
      togglePrayer,
      markRestDayActiveRecovery,
      addWater,
      setMorningSugar,
      toggleNutritionCheck,
      recordWorkout,
      addMeasurement,
      deleteMeasurement,
      replaceFullState,
      resetAllData,
    }),
    [
      state,
      todayKey,
      todayLog,
      stats,
      updateProfile,
      updatePrayerSettings,
      updateScheduleDay,
      updateAudioSettings,
      togglePrayer,
      markRestDayActiveRecovery,
      addWater,
      setMorningSugar,
      toggleNutritionCheck,
      recordWorkout,
      addMeasurement,
      deleteMeasurement,
      replaceFullState,
      resetAllData,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
