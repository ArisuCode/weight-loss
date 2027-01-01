import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppStoreProvider, useAppStore } from './store/AppStoreContext';
import type { CardioMode, TabId } from './store/types';
import { BottomNav } from './components/BottomNav';
import { OnboardingModal } from './components/OnboardingModal';
import { WorkoutPlayer } from './components/WorkoutPlayer';
import { CardioPlayer } from './components/CardioPlayer';
import { TodayTab } from './pages/TodayTab';
import { WorkoutsTab } from './pages/WorkoutsTab';
import { NutritionTab } from './pages/NutritionTab';
import { ProgressTab } from './pages/ProgressTab';

function AppShell() {
  const { state } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [showOnboarding, setShowOnboarding] = useState(!state.profile.onboardingCompleted);
  const [strengthOpen, setStrengthOpen] = useState(false);
  const [cardioSession, setCardioSession] = useState<{
    mode: CardioMode;
    effortSec: number;
    restSec: number;
    rounds: number;
  } | null>(null);

  return (
    <div className="min-h-dvh w-full bg-[#05070B] text-slate-100">
      {/* Mobile-first OLED shell centered on desktop */}
      <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#090D14] shadow-2xl overflow-x-hidden">
        <main className="flex-1 px-4 pb-24 safe-top">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'today' && (
                <TodayTab
                  onStartStrength={() => setStrengthOpen(true)}
                  onStartCardio={() =>
                    setCardioSession({
                      mode: 'brisk_walk',
                      effortSec: 40,
                      restSec: 20,
                      rounds: 8,
                    })
                  }
                />
              )}
              {activeTab === 'workouts' && (
                <WorkoutsTab
                  onStartStrength={() => setStrengthOpen(true)}
                  onStartCardio={(cfg) => setCardioSession(cfg)}
                />
              )}
              {activeTab === 'nutrition' && <NutritionTab />}
              {activeTab === 'progress' && (
                <ProgressTab onOpenOnboarding={() => setShowOnboarding(true)} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <BottomNav activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* Onboarding modal */}
      {showOnboarding && <OnboardingModal onClose={() => setShowOnboarding(false)} />}

      {/* Fullscreen interactive Strength player */}
      {strengthOpen && <WorkoutPlayer onClose={() => setStrengthOpen(false)} />}

      {/* Fullscreen Cardio player */}
      {cardioSession && (
        <CardioPlayer
          initialMode={cardioSession.mode}
          effortSec={cardioSession.effortSec}
          restSec={cardioSession.restSec}
          rounds={cardioSession.rounds}
          onClose={() => setCardioSession(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <AppShell />
    </AppStoreProvider>
  );
}
