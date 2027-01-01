import { motion } from 'framer-motion';
import { BarChart3, CalendarCheck2, Dumbbell, Utensils } from 'lucide-react';
import type { TabId } from '../store/types';
import { triggerHaptic } from '../services/native';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; Icon: typeof CalendarCheck2 }[] = [
  { id: 'today', label: "Aujourd'hui", Icon: CalendarCheck2 },
  { id: 'workouts', label: 'Séances', Icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrition', Icon: Utensils },
  { id: 'progress', label: 'Progrès', Icon: BarChart3 },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  const handleSelect = (id: TabId) => {
    if (id === activeTab) return;
    triggerHaptic('light');
    onChange(id);
  };

  return (
    <div className="pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 px-3 safe-bottom">
      <nav
        aria-label="Navigation principale"
        className="pointer-events-auto mb-2 grid grid-cols-4 rounded-2xl border border-white/[0.09] bg-[#0D1420]/90 p-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl"
      >
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className="relative flex flex-col items-center gap-1 rounded-xl py-2 transition-transform active:scale-92 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.div
                  layoutId="bottomDockActive"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  className="absolute inset-0 rounded-xl border border-emerald-400/30 bg-gradient-to-b from-emerald-500/20 to-emerald-500/[0.06] shadow-[0_0_20px_-4px_rgba(16,185,129,0.45)]"
                />
              )}
              <Icon
                className={`relative z-10 h-[19px] w-[19px] transition-colors ${
                  isActive ? 'text-emerald-300' : 'text-slate-400'
                }`}
                strokeWidth={isActive ? 2.4 : 1.8}
              />
              <span
                className={`relative z-10 text-[10px] font-bold leading-none tracking-tight transition-colors ${
                  isActive ? 'text-emerald-200' : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
