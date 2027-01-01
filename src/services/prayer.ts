import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import type { MadhabId, PrayerId, PrayerMethodId, PrayerSettings } from '../store/types';

export interface CityPreset {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  defaultMethod: PrayerMethodId;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Bamako', country: 'Mali', latitude: 12.6392, longitude: -8.0029, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Dakar', country: 'Sénégal', latitude: 14.7167, longitude: -17.4677, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Abidjan', country: "Côte d'Ivoire", latitude: 5.36, longitude: -4.0083, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Conakry', country: 'Guinée', latitude: 9.6412, longitude: -13.5784, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Ouagadougou', country: 'Burkina Faso', latitude: 12.3714, longitude: -1.5197, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Niamey', country: 'Niger', latitude: 13.5116, longitude: 2.1254, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Casablanca', country: 'Maroc', latitude: 33.5731, longitude: -7.5898, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Alger', country: 'Algérie', latitude: 36.7538, longitude: 3.0588, defaultMethod: 'MuslimWorldLeague' },
  { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, defaultMethod: 'MuslimWorldLeague' },
];

export const PRAYER_METHOD_LABELS: Record<PrayerMethodId, string> = {
  MuslimWorldLeague: 'Ligue Islamique Mondiale (MWL)',
  Egyptian: 'Autorité Égyptienne',
  Karachi: 'Karachi',
  UmmAlQura: 'Umm al-Qura (La Mecque)',
  Dubai: 'Dubaï',
  MoonsightingCommittee: 'Moonsighting Committee',
  NorthAmerica: 'ISNA (Amérique du Nord)',
  Kuwait: 'Koweït',
  Qatar: 'Qatar',
  Singapore: 'Singapour',
  Tehran: 'Téhéran',
  Turkey: 'Turquie (Diyanet)',
};

export interface ComputedPrayerSlot {
  id: PrayerId;
  label: string;
  time: Date;
  formattedTime: string;
  status: 'past' | 'current' | 'upcoming';
}

export interface DailyPrayerSchedule {
  slots: ComputedPrayerSlot[];
  currentPrayerId: PrayerId | null;
  nextPrayer: {
    id: PrayerId;
    label: string;
    time: Date;
    remainingMs: number;
    formattedCountdown: string;
  };
}

const PRAYER_LABELS: Record<PrayerId, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

function getCalculationParams(methodId: PrayerMethodId, madhabId: MadhabId) {
  let params;
  switch (methodId) {
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'MuslimWorldLeague':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }
  params.madhab = madhabId === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function computeDailyPrayerSchedule(
  settings: PrayerSettings,
  now: Date = new Date(),
): DailyPrayerSchedule {
  const coords = new Coordinates(settings.latitude, settings.longitude);
  const params = getCalculationParams(settings.method, settings.madhab);
  const todayTimes = new PrayerTimes(coords, now, params);

  const ordered: { id: PrayerId; time: Date }[] = [
    { id: 'fajr', time: todayTimes.fajr },
    { id: 'dhuhr', time: todayTimes.dhuhr },
    { id: 'asr', time: todayTimes.asr },
    { id: 'maghrib', time: todayTimes.maghrib },
    { id: 'isha', time: todayTimes.isha },
  ];

  // Determine current prayer window
  let currentPrayerId: PrayerId | null = null;
  let nextIdx = 0;

  for (let i = 0; i < ordered.length; i++) {
    if (now.getTime() >= ordered[i].time.getTime()) {
      currentPrayerId = ordered[i].id;
      nextIdx = i + 1;
    }
  }

  // If before Fajr today, current window is previous night's Isha, next is Fajr
  if (currentPrayerId === null) {
    currentPrayerId = 'isha';
    nextIdx = 0;
  }

  let nextPrayerId: PrayerId;
  let nextPrayerTime: Date;

  if (nextIdx >= ordered.length) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrowTimes = new PrayerTimes(coords, tomorrow, params);
    nextPrayerId = 'fajr';
    nextPrayerTime = tomorrowTimes.fajr;
  } else {
    nextPrayerId = ordered[nextIdx].id;
    nextPrayerTime = ordered[nextIdx].time;
  }

  const slots: ComputedPrayerSlot[] = ordered.map(({ id, time }) => {
    let status: ComputedPrayerSlot['status'] = 'upcoming';
    if (id === currentPrayerId) {
      status = 'current';
    } else if (now.getTime() >= time.getTime()) {
      status = 'past';
    }
    return {
      id,
      label: PRAYER_LABELS[id],
      time,
      formattedTime: formatTimeHHMM(time),
      status,
    };
  });

  const remainingMs = Math.max(0, nextPrayerTime.getTime() - now.getTime());

  return {
    slots,
    currentPrayerId,
    nextPrayer: {
      id: nextPrayerId,
      label: PRAYER_LABELS[nextPrayerId],
      time: nextPrayerTime,
      remainingMs,
      formattedCountdown: formatCountdown(remainingMs),
    },
  };
}

export function getPrayerTimesForDate(settings: PrayerSettings, date: Date): Record<PrayerId, Date> {
  const coords = new Coordinates(settings.latitude, settings.longitude);
  const params = getCalculationParams(settings.method, settings.madhab);
  const times = new PrayerTimes(coords, date, params);
  return {
    fajr: times.fajr,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}
