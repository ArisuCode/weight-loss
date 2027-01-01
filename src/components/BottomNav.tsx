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
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-[#1F2A3C] bg-[#090D14]/92 backdrop-blur-xl safe-bottom"
    >
      <div className="grid grid-cols-4 px-2 pt-2">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className="relative flex flex-col items-center gap-1 rounded-xl py-1.5 transition-colors active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.div
                  layoutId="bottomNavPill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute -top-2 h-0.5 w-8 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.75)]"
                />
              )}
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-emerald-500/15 text-emerald-400' : 'text-slate-400'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.3 : 1.8} />
              </div>
              <span
                className={`text-[11px] font-medium leading-none tracking-tight ${
                  isActive ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
