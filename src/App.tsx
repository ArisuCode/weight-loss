import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppStoreProvider, useAppStore } from './store/AppStoreContext';
import { MusicProvider } from './store/MusicContext';
import type { CardioMode, TabId } from './store/types';
import { BottomNav } from './components/BottomNav';
import { MiniMusicBar } from './components/MiniMusicBar';
import { MusicLibraryModal } from './components/MusicLibraryModal';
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
    <div className="min-h-dvh w-full bg-[#04060A] text-slate-100">
      {/* Mobile-first OLED shell centered on desktop */}
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#090D14] shadow-[0_0_80px_rgba(0,0,0,0.9)] overflow-x-clip">
        {/* Atmospheric top ambient lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_90%_60%_at_50%_-10%,rgba(16,185,129,0.16),rgba(6,182,212,0.05)_52%,transparent_80%)]"
        />

        <main className="relative z-10 flex-1 px-4 pb-32 safe-top">
          <MiniMusicBar variant="lobby" className="mb-3" />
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

      {showOnboarding && <OnboardingModal onClose={() => setShowOnboarding(false)} />}
      {strengthOpen && <WorkoutPlayer onClose={() => setStrengthOpen(false)} />}
      {cardioSession && (
        <CardioPlayer
          initialMode={cardioSession.mode}
          effortSec={cardioSession.effortSec}
          restSec={cardioSession.restSec}
          rounds={cardioSession.rounds}
          onClose={() => setCardioSession(null)}
        />
      )}
      <MusicLibraryModal />
    </div>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <MusicProvider>
        <AppShell />
      </MusicProvider>
    </AppStoreProvider>
  );
}
