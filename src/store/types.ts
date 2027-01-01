export type TabId = 'today' | 'workouts' | 'nutrition' | 'progress';

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Dimanche, 1 = Lundi ... 6 = Samedi

export type PlannedSessionType = 'strength' | 'cardio' | 'rest';

export type PrayerMethodId =
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'NorthAmerica'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey';

export type MadhabId = 'Shafi' | 'Hanafi';

export interface UserProfile {
  onboardingCompleted: boolean;
  pushupGoal: number;
  squatGoal: number;
  plankGoalSec: number;
  restDay: DayOfWeek;
  eveningTime: string; // HH:mm
  waterGoalMl: number;
  sugarTarget: number; // default 2, progressive 3 -> 2 -> 1 -> 0
}

export interface PrayerSettings {
  cityName: string;
  latitude: number;
  longitude: number;
  method: PrayerMethodId;
  madhab: MadhabId;
  prayerNotifEnabled: boolean;
  eveningNotifEnabled: boolean;
  weighInNotifEnabled: boolean;
  weighInDay: DayOfWeek;
}

export interface NutritionLog {
  morningSugarSpoons: number;
  familyLunchControlled: boolean;
  zeroSugaryDrinks: boolean;
  lightProteinDinner: boolean;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD local
  prayers: Record<PrayerId, boolean>;
  prayerReps: Record<PrayerId, number>;
  waterMl: number;
  nutrition: NutritionLog;
  restDayActiveRecovery: boolean;
}

export type DifficultyRating = 'easy' | 'perfect' | 'hard';

export type CardioMode = 'brisk_walk' | 'jogging' | 'intervals';

export interface GpsPoint {
  lat: number;
  lng: number;
  timestamp: number;
  accuracy?: number;
}

export interface WorkoutSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD local
  completedAt: string; // ISO timestamp for display sorting
  type: 'strength' | 'cardio';
  title: string;
  durationSec: number;
  totalVolume: number; // reps or effort intervals
  difficulty: DifficultyRating;
  addedWeightKg?: number;
  cardioMode?: CardioMode;
  distanceMeters?: number;
  avgPaceSecPerKm?: number;
  route?: GpsPoint[];
  notes?: string;
}

export interface ProgressionOverride {
  bonusReps?: number;
  bonusSec?: number;
  lastAddedWeightKg?: number;
  updatedAt?: string;
}

export interface MeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD local
  weightKg?: number;
  waistCm?: number;
}

export type PrepCountdownSec = 3 | 5 | 10;

export interface AppState {
  version: number;
  profile: UserProfile;
  prayerSettings: PrayerSettings;
  weeklySchedule: Record<DayOfWeek, PlannedSessionType>;
  dailyLogs: Record<string, DailyLog>;
  workoutHistory: WorkoutSessionRecord[];
  progressionOverrides: Record<string, ProgressionOverride>;
  measurements: MeasurementEntry[];
  audioSettings: {
    beepsEnabled: boolean;
    voiceEnabled: boolean;
    metronomeEnabled: boolean;
    prepCountdownSec: PrepCountdownSec;
  };
}
