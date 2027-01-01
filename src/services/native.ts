import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { App } from '@capacitor/app';
import { LocalNotifications, type ScheduleOptions } from '@capacitor/local-notifications';
import type { AppState, PrayerId } from '../store/types';
import { getPrayerTimesForDate } from './prayer';

export const isNative = (): boolean => Capacitor.isNativePlatform();

/**
 * Light/medium/heavy haptic feedback with web Vibration fallback.
 */
export async function triggerHaptic(kind: 'light' | 'medium' | 'heavy' | 'success' = 'light'): Promise<void> {
  try {
    if (isNative()) {
      if (kind === 'success') {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (kind === 'heavy') {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } else if (kind === 'medium') {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
      return;
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const pattern = kind === 'success' ? [18, 40, 26] : kind === 'heavy' ? 35 : kind === 'medium' ? 20 : 10;
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

/**
 * Configure OLED dark status bar on native Android.
 */
export async function initStatusBar(): Promise<void> {
  if (!isNative()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#090D14' });
  } catch {
    // ignore
  }
}

/**
 * Screen Wake Lock hook — keeps the screen awake during workouts & cardio.
 * Automatically re-acquires when tab/app returns to foreground.
 */
export function useWakeLock(active: boolean): boolean {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!active) {
      setLocked(false);
      return;
    }

    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;

    const acquire = async () => {
      if (disposed) return;
      try {
        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && navigator.wakeLock) {
          sentinel = await navigator.wakeLock.request('screen');
          if (!disposed) setLocked(true);
          sentinel.addEventListener('release', () => {
            if (!disposed) setLocked(false);
          });
        }
      } catch {
        if (!disposed) setLocked(false);
      }
    };

    acquire();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !disposed) {
        acquire();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let appListenerPromise: Promise<{ remove: () => Promise<void> }> | null = null;
    if (isNative()) {
      appListenerPromise = App.addListener('appStateChange', ({ isActive }) => {
        if (isActive && !disposed) {
          acquire();
        }
      });
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (appListenerPromise) {
        appListenerPromise.then((h) => h.remove()).catch(() => undefined);
      }
      if (sentinel) {
        sentinel.release().catch(() => undefined);
      }
      setLocked(false);
    };
  }, [active]);

  return locked;
}

const PRAYER_NOTIF_CONTENT: Record<PrayerId, { title: string; body: string }> = {
  fajr: { title: 'Post-Fajr · Pompes', body: '15 min après Fajr : valide ta première série de pompes !' },
  dhuhr: { title: 'Post-Dhuhr · Squats', body: 'Petite pause active : tes squats du midi t’attendent.' },
  asr: { title: 'Post-Asr · Pompes', body: 'Garde le rythme : série de pompes post-Asr.' },
  maghrib: { title: 'Post-Maghrib · Gainage', body: '45–60s de planche solide pour renforcer le tronc.' },
  isha: { title: 'Post-Isha · Pompes', body: 'Dernière série de la journée pour protéger ton streak.' },
};

const PRAYER_IDS: PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export interface NotificationResult {
  ok: boolean;
  message: string;
  scheduledCount: number;
}

/**
 * Schedule local notifications (+15 min after each of the 5 prayers, evening workout, weekly weigh-in).
 * Safe on web (falls back to a clear status message without throwing).
 */
export async function scheduleAllNotifications(state: AppState): Promise<NotificationResult> {
  if (!isNative()) {
    // Web fallback: report clearly that native notifications require Android APK,
    // while still checking browser Notification permission if available.
    const count =
      (state.prayerSettings.prayerNotifEnabled ? 5 : 0) +
      (state.prayerSettings.eveningNotifEnabled ? 1 : 0) +
      (state.prayerSettings.weighInNotifEnabled ? 1 : 0);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }

    return {
      ok: true,
      scheduledCount: count,
      message:
        count > 0
          ? `Préférences enregistrées (${count} rappels). Les notifications natives s’activent sur Android.`
          : 'Tous les rappels sont désactivés.',
    };
  }

  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') {
      return {
        ok: false,
        scheduledCount: 0,
        message: 'Permission de notifications refusée sur l’appareil.',
      };
    }

    // Clear previous NizamFit notifications (IDs 100..199)
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    const notifications: ScheduleOptions['notifications'] = [];
    const now = new Date();

    // 1. Post-prayer reminders (+15 min after each prayer for today & tomorrow)
    if (state.prayerSettings.prayerNotifEnabled) {
      const todayTimes = getPrayerTimesForDate(state.prayerSettings, now);
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const tomorrowTimes = getPrayerTimesForDate(state.prayerSettings, tomorrow);

      PRAYER_IDS.forEach((prayerId, idx) => {
        const targetToday = new Date(todayTimes[prayerId].getTime() + 15 * 60 * 1000);
        const target =
          targetToday.getTime() > now.getTime()
            ? targetToday
            : new Date(tomorrowTimes[prayerId].getTime() + 15 * 60 * 1000);

        notifications.push({
          id: 101 + idx,
          title: PRAYER_NOTIF_CONTENT[prayerId].title,
          body: PRAYER_NOTIF_CONTENT[prayerId].body,
          schedule: {
            at: target,
            allowWhileIdle: true,
          },
        });
      });
    }

    // 2. Evening workout reminder (daily repeating at profile.eveningTime)
    if (state.prayerSettings.eveningNotifEnabled) {
      const [hourStr, minStr] = state.profile.eveningTime.split(':');
      const hour = Number(hourStr) || 20;
      const minute = Number(minStr) || 30;
      notifications.push({
        id: 120,
        title: 'NizamFit · Séance du soir',
        body: 'Prêt pour ta séance ? Ouvre l’application pour démarrer en 1 tap.',
        schedule: {
          on: { hour, minute },
          repeats: true,
          allowWhileIdle: true,
        },
      });
    }

    // 3. Weekly morning weigh-in reminder
    if (state.prayerSettings.weighInNotifEnabled) {
      // Capacitor weekday: 1 = Sunday .. 7 = Saturday
      const capWeekday = state.prayerSettings.weighInDay + 1;
      notifications.push({
        id: 130,
        title: 'NizamFit · Pesée à jeun',
        body: 'Prends 30 secondes pour noter ton poids du matin.',
        schedule: {
          on: { weekday: capWeekday, hour: 7, minute: 30 },
          repeats: true,
          allowWhileIdle: true,
        },
      });
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }

    return {
      ok: true,
      scheduledCount: notifications.length,
      message:
        notifications.length > 0
          ? `${notifications.length} notification(s) locale(s) planifiée(s) sur Android.`
          : 'Toutes les notifications locales ont été désactivées.',
    };
  } catch {
    return {
      ok: false,
      scheduledCount: 0,
      message: 'Erreur lors de la planification des notifications locales.',
    };
  }
}
