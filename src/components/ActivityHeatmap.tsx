import { useState } from 'react';
import type { HeatmapDay } from '../store/AppStoreContext';

const LEVEL_COLORS: Record<HeatmapDay['level'], string> = {
  0: 'bg-[#0E141F] border-[#1B2536]',
  1: 'bg-emerald-950/90 border-emerald-800/60',
  2: 'bg-emerald-800/80 border-emerald-600/60',
  3: 'bg-emerald-600 border-emerald-400/70',
  4: 'bg-emerald-400 border-emerald-200/80 shadow-[0_0_8px_rgba(16,185,129,0.45)]',
};

export function ActivityHeatmap({ days }: { days: HeatmapDay[] }) {
  const [selected, setSelected] = useState<HeatmapDay | null>(null);

  // Organize into columns of 7 days (12 weeks)
  const columns: HeatmapDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    columns.push(days.slice(i, i + 7));
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-12 gap-1.5">
        {columns.map((week, wIdx) => (
          <div key={wIdx} className="flex flex-col gap-1.5">
            {week.map((day) => {
              const isSelected = selected?.date === day.date;
              const colorClass =
                day.level === 0 && day.isRestDay
                  ? 'bg-cyan-950/60 border-cyan-700/40'
                  : LEVEL_COLORS[day.level];
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelected(day)}
                  title={`${day.label} — ${day.prayersCount}/5 prières`}
                  aria-label={`${day.label}: ${day.prayersCount} sur 5 prières`}
                  className={`aspect-square w-full rounded-[4px] border transition-transform active:scale-90 ${colorClass} ${
                    isSelected ? 'ring-2 ring-amber-400' : ''
                  }`}
                />
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        {selected ? (
          <span className="truncate font-medium text-slate-200">
            {selected.label} · {selected.prayersCount}/5 prières
            {selected.hasWorkout ? ' · Séance ✓' : selected.isRestDay ? ' · Repos protégé' : ''}
          </span>
        ) : (
          <span>12 dernières semaines (touche une case)</span>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[#1B2536] bg-[#0E141F]" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-800/80" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" />
        </div>
      </div>
    </div>
  );
}
