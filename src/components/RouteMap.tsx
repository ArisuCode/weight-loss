import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Compass, Map as MapIcon, Navigation, WifiOff } from 'lucide-react';
import type { GpsPoint } from '../store/types';
import { formatDistance, haversineMeters } from '../services/gps';

interface RouteMapProps {
  route: GpsPoint[];
  fallbackCenter: { lat: number; lng: number };
  live?: boolean;
  heightClass?: string;
}

/**
 * 100% offline OLED vector GPS trace visualizer.
 * Projects WGS-84 coordinates into a crisp local meter plane with tactical grid,
 * scale bar, glowing emerald polyline, cyan start dot, and pulsing current position.
 */
function OfflineVectorTrace({
  route,
  live,
}: {
  route: GpsPoint[];
  live: boolean;
}) {
  const projected = useMemo(() => {
    if (route.length === 0) return null;
    const lat0 = route[0].lat;
    const lng0 = route[0].lng;
    const cosLat = Math.cos((lat0 * Math.PI) / 180);
    const metersPerDegLat = 111_132;
    const metersPerDegLng = 111_320 * Math.max(0.1, cosLat);

    const ptsM = route.map((p) => ({
      x: (p.lng - lng0) * metersPerDegLng,
      y: -(p.lat - lat0) * metersPerDegLat, // North up
    }));

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of ptsM) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const spanX = Math.max(40, maxX - minX);
    const spanY = Math.max(40, maxY - minY);
    const span = Math.max(spanX, spanY);
    const pad = 28;
    const vbW = 320;
    const vbH = 200;
    const usableW = vbW - pad * 2;
    const usableH = vbH - pad * 2;
    const scale = Math.min(usableW / span, usableH / span);

    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const svgPts = ptsM.map((p) => ({
      sx: vbW / 2 + (p.x - midX) * scale,
      sy: vbH / 2 + (p.y - midY) * scale,
    }));

    // Scale bar length (~70px on screen)
    const rawScaleMeters = 70 / scale;
    const niceSteps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
    const barMeters = niceSteps.find((s) => s >= rawScaleMeters) ?? 5000;
    const barPx = Math.min(110, Math.max(36, barMeters * scale));

    const pathD = svgPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.sx.toFixed(1)} ${p.sy.toFixed(1)}`)
      .join(' ');

    return {
      pathD,
      start: svgPts[0],
      end: svgPts[svgPts.length - 1],
      barMeters,
      barPx,
    };
  }, [route]);

  return (
    <div className="relative h-full w-full bg-[#090D14]">
      <svg viewBox="0 0 320 200" className="h-full w-full select-none">
        <defs>
          <pattern id="gpsGrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#141F30" strokeWidth="1" />
          </pattern>
          <radialGradient id="gpsCenterGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#090D14" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="320" height="200" fill="url(#gpsGrid)" />
        <rect width="320" height="200" fill="url(#gpsCenterGlow)" />

        {/* Compass North indicator */}
        <g transform="translate(294, 24)">
          <circle r="11" fill="#131A26" stroke="#243247" strokeWidth="1.2" />
          <text x="0" y="3.5" textAnchor="middle" fill="#94A3B8" fontSize="9" fontWeight="800">
            N
          </text>
        </g>

        {projected ? (
          <>
            {/* Route glow + crisp emerald line */}
            <path
              d={projected.pathD}
              fill="none"
              stroke="#10B981"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.22"
            />
            <path
              d={projected.pathD}
              fill="none"
              stroke="#10B981"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Start point (Cyan) */}
            <circle cx={projected.start.sx} cy={projected.start.sy} r="5" fill="#06B6D4" stroke="#090D14" strokeWidth="2" />

            {/* Current / End point (Emerald pulsing) */}
            {live && (
              <circle
                cx={projected.end.sx}
                cy={projected.end.sy}
                r="11"
                fill="#10B981"
                opacity="0.28"
                className="animate-ping"
                style={{ transformOrigin: `${projected.end.sx}px ${projected.end.sy}px` }}
              />
            )}
            <circle
              cx={projected.end.sx}
              cy={projected.end.sy}
              r="5.5"
              fill="#34D399"
              stroke="#090D14"
              strokeWidth="2"
            />

            {/* Scale bar */}
            <g transform="translate(14, 182)">
              <line x1="0" y1="0" x2={projected.barPx} y2="0" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
              <line x1="0" y1="-4" x2="0" y2="2" stroke="#94A3B8" strokeWidth="1.5" />
              <line x1={projected.barPx} y1="-4" x2={projected.barPx} y2="2" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="0" y="-7" fill="#94A3B8" fontSize="9.5" fontWeight="700">
                {formatDistance(projected.barMeters)}
              </text>
            </g>
          </>
        ) : (
          <g>
            <circle cx="160" cy="96" r="34" fill="none" stroke="#1F2A3C" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="160" cy="96" r="16" fill="none" stroke="#10B981" strokeWidth="1.5" opacity="0.5" />
            <circle cx="160" cy="96" r="5" fill="#10B981" />
            <text x="160" y="152" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              En attente de déplacement GPS…
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Hybrid Route Map:
 * - Online: dark-styled OpenStreetMap via Leaflet (no API key, live pan/fit)
 * - Offline / Fallback: crisp 100% offline OLED vector GPS trace
 */
export function RouteMap({
  route,
  fallbackCenter,
  live = false,
  heightClass = 'h-48',
}: RouteMapProps) {
  const [mode, setMode] = useState<'map' | 'vector'>(() =>
    typeof navigator !== 'undefined' && navigator.onLine ? 'map' : 'vector',
  );
  const [tileErrors, setTileErrors] = useState(0);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polyRef = useRef<L.Polyline | null>(null);
  const glowPolyRef = useRef<L.Polyline | null>(null);
  const startMarkerRef = useRef<L.CircleMarker | null>(null);
  const endMarkerRef = useRef<L.CircleMarker | null>(null);

  // Switch automatically to vector mode if too many tiles fail (offline)
  useEffect(() => {
    if (tileErrors >= 4 && mode === 'map') {
      setMode('vector');
    }
  }, [mode, tileErrors]);

  // Initialize Leaflet map when in 'map' mode
  useEffect(() => {
    if (mode !== 'map' || !mapContainerRef.current) return;

    const initialCenter: [number, number] =
      route.length > 0
        ? [route[route.length - 1].lat, route[route.length - 1].lng]
        : [fallbackCenter.lat, fallbackCenter.lng];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 16,
      zoomControl: false,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OSM',
    });

    tileLayer.on('tileerror', () => {
      setTileErrors((c) => c + 1);
    });
    tileLayer.addTo(map);

    const glowPoly = L.polyline([], {
      color: '#10B981',
      weight: 9,
      opacity: 0.25,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    const poly = L.polyline([], {
      color: '#10B981',
      weight: 4,
      opacity: 0.96,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map);

    mapRef.current = map;
    glowPolyRef.current = glowPoly;
    polyRef.current = poly;

    return () => {
      map.remove();
      mapRef.current = null;
      glowPolyRef.current = null;
      polyRef.current = null;
      startMarkerRef.current = null;
      endMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Update route geometry & markers on Leaflet map
  useEffect(() => {
    const map = mapRef.current;
    const poly = polyRef.current;
    const glowPoly = glowPolyRef.current;
    if (!map || !poly || !glowPoly) return;

    const latLngs: [number, number][] = route.map((p) => [p.lat, p.lng]);
    poly.setLatLngs(latLngs);
    glowPoly.setLatLngs(latLngs);

    if (latLngs.length > 0) {
      const first = latLngs[0];
      const last = latLngs[latLngs.length - 1];

      if (!startMarkerRef.current) {
        startMarkerRef.current = L.circleMarker(first, {
          radius: 5.5,
          fillColor: '#06B6D4',
          color: '#090D14',
          weight: 2,
          fillOpacity: 1,
        }).addTo(map);
      } else {
        startMarkerRef.current.setLatLng(first);
      }

      if (!endMarkerRef.current) {
        endMarkerRef.current = L.circleMarker(last, {
          radius: 6.5,
          fillColor: '#34D399',
          color: '#090D14',
          weight: 2.5,
          fillOpacity: 1,
        }).addTo(map);
      } else {
        endMarkerRef.current.setLatLng(last);
      }

      if (live) {
        map.panTo(last, { animate: true, duration: 0.4 });
      } else if (latLngs.length >= 2) {
        const span = haversineMeters(route[0], route[route.length - 1]);
        if (span > 15) {
          map.fitBounds(poly.getBounds(), { padding: [26, 26], maxZoom: 17 });
        } else {
          map.setView(last, 16);
        }
      } else {
        map.setView(last, 16);
      }
    }
  }, [route, live, mode]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-[#243247] bg-[#090D14] ${heightClass}`}>
      {mode === 'map' ? (
        <div ref={mapContainerRef} className="nizam-leaflet-map h-full w-full z-0" />
      ) : (
        <OfflineVectorTrace route={route} live={live} />
      )}

      {/* Map / Offline Vector toggle pill */}
      <div className="absolute left-2.5 top-2.5 z-[400] flex items-center gap-1 rounded-xl border border-[#243247] bg-[#090D14]/88 p-0.5 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            setTileErrors(0);
            setMode('map');
          }}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
            mode === 'map' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'
          }`}
        >
          <MapIcon className="h-3 w-3" />
          Carte
        </button>
        <button
          type="button"
          onClick={() => setMode('vector')}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
            mode === 'vector' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
          }`}
        >
          {tileErrors >= 4 ? <WifiOff className="h-3 w-3" /> : <Compass className="h-3 w-3" />}
          Tracé
        </button>
      </div>

      {/* Points count pill */}
      {route.length > 0 && (
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-[400] flex items-center gap-1 rounded-full border border-emerald-400/30 bg-[#090D14]/85 px-2.5 py-1 text-[10px] font-bold text-emerald-300 backdrop-blur-md tabular-nums">
          <Navigation className="h-3 w-3" />
          {route.length} pts
        </div>
      )}
    </div>
  );
}
