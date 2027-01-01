import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { GpsPoint } from '../store/types';

export type GpsStatus = 'idle' | 'searching' | 'tracking' | 'denied' | 'unavailable';

const EARTH_RADIUS_M = 6_371_000;

/**
 * Haversine distance in meters between two WGS-84 coordinates.
 */
export function haversineMeters(a: Pick<GpsPoint, 'lat' | 'lng'>, b: Pick<GpsPoint, 'lat' | 'lng'>): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function computeRouteDistanceMeters(route: GpsPoint[]): number {
  if (route.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += haversineMeters(route[i - 1], route[i]);
  }
  return Math.round(total);
}

/**
 * Formats distance cleanly: meters below 1 km (e.g. "640 m"), km above (e.g. "2.45 km").
 */
export function formatDistance(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe < 1000) return `${safe} m`;
  return `${(safe / 1000).toFixed(2)} km`;
}

/**
 * Formats pace as MM'SS"/km (returns "--'--\"" when not enough distance yet).
 */
export function formatPace(secPerKm?: number): string {
  if (!secPerKm || !Number.isFinite(secPerKm) || secPerKm <= 0 || secPerKm > 3600) {
    return "--'--\"";
  }
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}'${String(s).padStart(2, '0')}"`;
}

export function computeAvgPaceSecPerKm(durationSec: number, distanceMeters: number): number | undefined {
  if (distanceMeters < 25 || durationSec < 5) return undefined;
  return durationSec / (distanceMeters / 1000);
}

/**
 * Filters GPS noise: rejects very low accuracy fixes, tiny stationary drift (< 2.5m),
 * and impossible teleports (> 12 m/s ≈ 43 km/h).
 */
export function shouldAcceptPoint(prev: GpsPoint | undefined, next: GpsPoint): boolean {
  if (next.accuracy !== undefined && next.accuracy > 45 && prev !== undefined) {
    return false;
  }
  if (!prev) return true;
  const dist = haversineMeters(prev, next);
  if (dist < 2.5) return false;
  const dtSec = Math.max(0.5, (next.timestamp - prev.timestamp) / 1000);
  const speedMs = dist / dtSec;
  if (speedMs > 12) return false;
  return true;
}

/**
 * Compact route before saving into localStorage (keeps start, end, and <= maxPoints evenly sampled).
 */
export function compactRoute(route: GpsPoint[], maxPoints = 600): GpsPoint[] {
  if (route.length <= maxPoints) return route;
  const step = (route.length - 1) / (maxPoints - 1);
  const out: GpsPoint[] = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(route[Math.round(i * step)]);
  }
  return out;
}

export interface GpsWatcherHandle {
  stop: () => Promise<void>;
}

/**
 * Starts high-accuracy GPS watching via Capacitor Geolocation on Android,
 * or standard browser Geolocation API on web.
 */
export async function startGpsWatch(
  onPoint: (point: GpsPoint) => void,
  onStatus: (status: GpsStatus, accuracy?: number) => void,
): Promise<GpsWatcherHandle> {
  onStatus('searching');

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await Geolocation.requestPermissions();
      if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
        onStatus('denied');
        return { stop: async () => undefined };
      }

      const watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 2000,
        },
        (position, err) => {
          if (err || !position) {
            return;
          }
          const pt: GpsPoint = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            timestamp: position.timestamp || Date.now(),
            accuracy: position.coords.accuracy ? Math.round(position.coords.accuracy) : undefined,
          };
          onStatus('tracking', pt.accuracy);
          onPoint(pt);
        },
      );

      return {
        stop: async () => {
          try {
            await Geolocation.clearWatch({ id: watchId });
          } catch {
            // ignore
          }
        },
      };
    } catch {
      onStatus('unavailable');
      return { stop: async () => undefined };
    }
  }

  // Web fallback
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    onStatus('unavailable');
    return { stop: async () => undefined };
  }

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const pt: GpsPoint = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        timestamp: pos.timestamp || Date.now(),
        accuracy: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : undefined,
      };
      onStatus('tracking', pt.accuracy);
      onPoint(pt);
    },
    (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        onStatus('denied');
      } else {
        onStatus('unavailable');
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 2000,
    },
  );

  return {
    stop: async () => {
      navigator.geolocation.clearWatch(watchId);
    },
  };
}
