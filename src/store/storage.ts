import type { AppState, DailyLog, DayOfWeek, PlannedSessionType, PrayerId, PrepCountdownSec } from './types';

export const STORAGE_KEY = 'nizamfit_state_v1';
export const CURRENT_VERSION = 1;

/**
 * Local calendar date key YYYY-MM-DD (never UTC toISOString().slice(0,10)).
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, delta: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export const DEFAULT_WEEKLY_SCHEDULE: Record<DayOfWeek, PlannedSessionType> = {
  0: 'rest', // Dimanche
  1: 'strength', // Lundi
  2: 'cardio', // Mardi
  3: 'strength', // Mercredi
  4: 'cardio', // Jeudi
  5: 'strength', // Vendredi
  6: 'cardio', // Samedi
};

export function createEmptyDailyLog(date: string, defaultSugar = 3): DailyLog {
  return {
    date,
    prayers: {
      fajr: false,
      dhuhr: false,
      asr: false,
      maghrib: false,
      isha: false,
    },
    prayerReps: {
      fajr: 0,
      dhuhr: 0,
      asr: 0,
      maghrib: 0,
      isha: 0,
    },
    waterMl: 0,
    nutrition: {
      morningSugarSpoons: defaultSugar,
      familyLunchControlled: false,
      zeroSugaryDrinks: false,
      lightProteinDinner: false,
    },
    restDayActiveRecovery: false,
  };
}

export function createDefaultState(): AppState {
  return {
    version: CURRENT_VERSION,
    profile: {
      onboardingCompleted: false,
      pushupGoal: 30,
      squatGoal: 30,
      plankGoalSec: 50,
      restDay: 0,
      eveningTime: '20:30',
      waterGoalMl: 2500,
      sugarTarget: 2,
    },
    prayerSettings: {
      cityName: 'Bamako',
      latitude: 12.6392,
      longitude: -8.0029,
      method: 'MuslimWorldLeague',
      madhab: 'Shafi',
      prayerNotifEnabled: false,
      eveningNotifEnabled: false,
      weighInNotifEnabled: false,
      weighInDay: 1,
    },
    weeklySchedule: { ...DEFAULT_WEEKLY_SCHEDULE },
    dailyLogs: {},
    workoutHistory: [],
    progressionOverrides: {},
    measurements: [],
    audioSettings: {
      beepsEnabled: true,
      voiceEnabled: true,
      metronomeEnabled: true,
      prepCountdownSec: 3,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function migrateState(raw: unknown): AppState {
  const base = createDefaultState();
  if (!isObject(raw)) return base;

  const profileRaw = isObject(raw.profile) ? raw.profile : {};
  const prayerRaw = isObject(raw.prayerSettings) ? raw.prayerSettings : {};
  const scheduleRaw = isObject(raw.weeklySchedule) ? raw.weeklySchedule : {};
  const audioRaw = isObject(raw.audioSettings) ? raw.audioSettings : {};

  const weeklySchedule: Record<DayOfWeek, PlannedSessionType> = { ...base.weeklySchedule };
  ([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).forEach((day) => {
    const val = scheduleRaw[String(day)];
    if (val === 'strength' || val === 'cardio' || val === 'rest') {
      weeklySchedule[day] = val;
    }
  });

  const dailyLogs: Record<string, DailyLog> = {};
  if (isObject(raw.dailyLogs)) {
    for (const [key, entry] of Object.entries(raw.dailyLogs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isObject(entry)) continue;
      const empty = createEmptyDailyLog(key);
      const prayersRaw = isObject(entry.prayers) ? entry.prayers : {};
      const repsRaw = isObject(entry.prayerReps) ? entry.prayerReps : {};
      const nutriRaw = isObject(entry.nutrition) ? entry.nutrition : {};
      PRAYER_IDS.forEach((p) => {
        empty.prayers[p] = Boolean(prayersRaw[p]);
        const r = Number(repsRaw[p]);
        empty.prayerReps[p] = Number.isFinite(r) && r >= 0 ? r : 0;
      });
      const w = Number(entry.waterMl);
      empty.waterMl = Number.isFinite(w) && w >= 0 ? Math.min(w, 10000) : 0;
      const spoons = Number(nutriRaw.morningSugarSpoons);
      empty.nutrition = {
        morningSugarSpoons: Number.isFinite(spoons) && spoons >= 0 ? Math.min(spoons, 10) : 3,
        familyLunchControlled: Boolean(nutriRaw.familyLunchControlled),
        zeroSugaryDrinks: Boolean(nutriRaw.zeroSugaryDrinks),
        lightProteinDinner: Boolean(nutriRaw.lightProteinDinner),
      };
      empty.restDayActiveRecovery = Boolean(entry.restDayActiveRecovery);
      dailyLogs[key] = empty;
    }
  }

  const workoutHistory = Array.isArray(raw.workoutHistory)
    ? raw.workoutHistory.filter((item): item is AppState['workoutHistory'][number] => {
        return (
          isObject(item) &&
          typeof item.id === 'string' &&
          typeof item.date === 'string' &&
          (item.type === 'strength' || item.type === 'cardio') &&
          typeof item.title === 'string' &&
          typeof item.durationSec === 'number'
        );
      })
    : [];

  const measurements = Array.isArray(raw.measurements)
    ? raw.measurements.filter((item): item is AppState['measurements'][number] => {
        return (
          isObject(item) &&
          typeof item.id === 'string' &&
          typeof item.date === 'string' &&
          (typeof item.weightKg === 'number' || typeof item.waistCm === 'number')
        );
      })
    : [];

  const progressionOverrides: AppState['progressionOverrides'] = {};
  if (isObject(raw.progressionOverrides)) {
    for (const [k, v] of Object.entries(raw.progressionOverrides)) {
      if (isObject(v)) {
        progressionOverrides[k] = {
          bonusReps: typeof v.bonusReps === 'number' ? Math.max(0, v.bonusReps) : 0,
          bonusSec: typeof v.bonusSec === 'number' ? Math.max(0, v.bonusSec) : 0,
          lastAddedWeightKg:
            typeof v.lastAddedWeightKg === 'number' ? Math.max(0, v.lastAddedWeightKg) : 0,
          updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
        };
      }
    }
  }

  const restDay = Number(profileRaw.restDay);
  const weighInDay = Number(prayerRaw.weighInDay);
  const prepSecRaw = Number(audioRaw.prepCountdownSec);
  const prepCountdownSec: PrepCountdownSec =
    prepSecRaw === 5 || prepSecRaw === 10 ? prepSecRaw : base.audioSettings.prepCountdownSec;

  return {
    version: CURRENT_VERSION,
    profile: {
      onboardingCompleted: Boolean(profileRaw.onboardingCompleted),
      pushupGoal: clampNum(profileRaw.pushupGoal, 5, 200, base.profile.pushupGoal),
      squatGoal: clampNum(profileRaw.squatGoal, 5, 200, base.profile.squatGoal),
      plankGoalSec: clampNum(profileRaw.plankGoalSec, 15, 300, base.profile.plankGoalSec),
      restDay: (restDay >= 0 && restDay <= 6 ? restDay : base.profile.restDay) as DayOfWeek,
      eveningTime:
        typeof profileRaw.eveningTime === 'string' && /^\d{2}:\d{2}$/.test(profileRaw.eveningTime)
          ? profileRaw.eveningTime
          : base.profile.eveningTime,
      waterGoalMl: clampNum(profileRaw.waterGoalMl, 1000, 6000, base.profile.waterGoalMl),
      sugarTarget: clampNum(profileRaw.sugarTarget, 0, 5, base.profile.sugarTarget),
    },
    prayerSettings: {
      cityName:
        typeof prayerRaw.cityName === 'string' && prayerRaw.cityName.trim().length > 0
          ? prayerRaw.cityName.trim()
          : base.prayerSettings.cityName,
      latitude: clampFloat(prayerRaw.latitude, -90, 90, base.prayerSettings.latitude),
      longitude: clampFloat(prayerRaw.longitude, -180, 180, base.prayerSettings.longitude),
      method:
        typeof prayerRaw.method === 'string'
          ? (prayerRaw.method as AppState['prayerSettings']['method'])
          : base.prayerSettings.method,
      madhab: prayerRaw.madhab === 'Hanafi' ? 'Hanafi' : 'Shafi',
      prayerNotifEnabled: Boolean(prayerRaw.prayerNotifEnabled),
      eveningNotifEnabled: Boolean(prayerRaw.eveningNotifEnabled),
      weighInNotifEnabled: Boolean(prayerRaw.weighInNotifEnabled),
      weighInDay: (weighInDay >= 0 && weighInDay <= 6
        ? weighInDay
        : base.prayerSettings.weighInDay) as DayOfWeek,
    },
    weeklySchedule,
    dailyLogs,
    workoutHistory,
    progressionOverrides,
    measurements,
    audioSettings: {
      beepsEnabled:
        typeof audioRaw.beepsEnabled === 'boolean'
          ? audioRaw.beepsEnabled
          : base.audioSettings.beepsEnabled,
      voiceEnabled:
        typeof audioRaw.voiceEnabled === 'boolean'
          ? audioRaw.voiceEnabled
          : base.audioSettings.voiceEnabled,
      metronomeEnabled:
        typeof audioRaw.metronomeEnabled === 'boolean'
          ? audioRaw.metronomeEnabled
          : base.audioSettings.metronomeEnabled,
      prepCountdownSec,
    },
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampFloat(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as unknown;
    return migrateState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing — ignore silently
  }
}

export function exportStateJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'NizamFit',
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  );
}

export function importStateJson(jsonString: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonString) as unknown;
    if (!isObject(parsed)) {
      return { ok: false, error: 'Format JSON invalide.' };
    }
    const payload = isObject(parsed.data) ? parsed.data : parsed;
    if (!('profile' in payload) && !('dailyLogs' in payload) && !('workoutHistory' in payload)) {
      return { ok: false, error: 'Ce fichier ne semble pas être une sauvegarde NizamFit.' };
    }
    return { ok: true, state: migrateState(payload) };
  } catch {
    return { ok: false, error: 'Impossible de lire le JSON sélectionné.' };
  }
}

export function resetState(): AppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return createDefaultState();
}
