interface CircularTimerProps {
  remainingSec: number;
  totalSec: number;
  size?: number;
  strokeWidth?: number;
  accent?: 'emerald' | 'cyan' | 'amber';
  label?: string;
  sublabel?: string;
}

const ACCENT_HEX = {
  emerald: '#10B981',
  cyan: '#06B6D4',
  amber: '#F59E0B',
};

export function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CircularTimer({
  remainingSec,
  totalSec,
  size = 188,
  strokeWidth = 10,
  accent = 'emerald',
  label,
  sublabel,
}: CircularTimerProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  const dashOffset = circumference * (1 - progress);
  const strokeColor = ACCENT_HEX[accent];

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#182233"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease',
            filter: `drop-shadow(0 0 8px ${strokeColor}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {label && (
          <span className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {label}
          </span>
        )}
        <span className="tabular-nums text-[40px] font-bold leading-none tracking-tight text-slate-50">
          {formatClock(remainingSec)}
        </span>
        {sublabel && <span className="mt-1.5 text-xs font-medium text-slate-400">{sublabel}</span>}
      </div>
    </div>
  );
}
