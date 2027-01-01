import { AnimatePresence, motion } from 'framer-motion';
import { FastForward } from 'lucide-react';

interface PrepCountdownProps {
  secondsLeft: number;
  totalSeconds: number;
  isGoFlash: boolean;
  accent?: 'emerald' | 'cyan' | 'amber';
  subtitle?: string;
  paused?: boolean;
  onAdd3s: () => void;
  onSkip: () => void;
  className?: string;
}

const ACCENT_STYLES = {
  emerald: {
    ring: '#10B981',
    border: 'border-emerald-400/35',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    dot: 'bg-emerald-400',
    skipBtn: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25',
  },
  cyan: {
    ring: '#06B6D4',
    border: 'border-cyan-400/35',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    dot: 'bg-cyan-400',
    skipBtn: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25',
  },
  amber: {
    ring: '#F59E0B',
    border: 'border-amber-400/35',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    dot: 'bg-amber-400',
    skipBtn: 'border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
  },
};

export function PrepCountdown({
  secondsLeft,
  totalSeconds,
  isGoFlash,
  accent = 'emerald',
  subtitle,
  paused = false,
  onAdd3s,
  onSkip,
  className = '',
}: PrepCountdownProps) {
  const styles = ACCENT_STYLES[accent];
  const ringSize = 84;
  const strokeWidth = 6;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = isGoFlash
    ? 1
    : totalSeconds > 0
      ? Math.max(0, Math.min(1, secondsLeft / totalSeconds))
      : 0;
  const dashOffset = circumference * (1 - progress);
  const strokeColor = isGoFlash ? '#10B981' : secondsLeft <= 3 ? '#F59E0B' : styles.ring;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      role="status"
      aria-live="assertive"
      className={`flex w-full items-center gap-3.5 rounded-2xl border bg-[#101723]/95 px-3.5 py-2.5 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.85)] backdrop-blur-sm ${
        isGoFlash ? 'border-emerald-400/60 bg-emerald-500/10' : styles.border
      } ${className}`}
    >
      {/* Left: Big clear 3 -> 2 -> 1 -> GO ! ring */}
      <div
        className="relative flex shrink-0 items-center justify-center"
        style={{ width: ringSize, height: ringSize }}
      >
        <svg width={ringSize} height={ringSize} className="-rotate-90">
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke="#1A2435"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 0.35s linear, stroke 0.2s ease',
              filter: `drop-shadow(0 0 8px ${strokeColor}80)`,
            }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={isGoFlash ? 'go' : secondsLeft}
              initial={{ scale: 1.32, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.78, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className={
                isGoFlash
                  ? 'text-[22px] font-black tracking-tight text-emerald-300 drop-shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                  : 'tabular-nums text-4xl font-black leading-none text-white drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]'
              }
            >
              {isGoFlash ? 'GO !' : secondsLeft}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Label, context & discreet +3s / Passer buttons */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                isGoFlash
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : styles.badge
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isGoFlash ? 'bg-emerald-300' : paused ? 'bg-slate-400' : `${styles.dot} animate-pulse`
                }`}
              />
              {isGoFlash ? 'C’est parti !' : paused ? 'En pause' : 'Prépare-toi'}
            </span>
          </div>
          <p className="truncate text-xs font-medium text-slate-300">
            {isGoFlash
              ? 'Départ du chrono !'
              : subtitle || 'Mets-toi en position'}
          </p>
        </div>

        {!isGoFlash && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAdd3s}
              aria-label="Ajouter 3 secondes de préparation"
              className="inline-flex items-center justify-center rounded-lg border border-[#26344A] bg-[#0B111C] px-3 py-1.5 text-[11px] font-bold text-slate-200 transition-colors hover:border-slate-500 active:scale-95 tabular-nums"
            >
              +3s
            </button>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Passer le décompte et démarrer tout de suite"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors active:scale-95 ${styles.skipBtn}`}
            >
              <FastForward className="h-3 w-3" />
              Passer
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
