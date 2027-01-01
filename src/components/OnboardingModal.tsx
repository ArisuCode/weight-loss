import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, Scale, Sliders, X } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { DayOfWeek } from '../store/types';
import { triggerHaptic } from '../services/native';

const DAY_NAMES: { day: DayOfWeek; short: string; label: string }[] = [
  { day: 1, short: 'Lun', label: 'Lundi' },
  { day: 2, short: 'Mar', label: 'Mardi' },
  { day: 3, short: 'Mer', label: 'Mercredi' },
  { day: 4, short: 'Jeu', label: 'Jeudi' },
  { day: 5, short: 'Ven', label: 'Vendredi' },
  { day: 6, short: 'Sam', label: 'Samedi' },
  { day: 0, short: 'Dim', label: 'Dimanche' },
];

export function OnboardingModal({ onClose }: { onClose: () => void }) {
  const { state, updateProfile, addMeasurement } = useAppStore();
  const [step, setStep] = useState(0);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [pushupGoal, setPushupGoal] = useState(state.profile.pushupGoal);
  const [restDay, setRestDay] = useState<DayOfWeek>(state.profile.restDay);
  const [eveningTime, setEveningTime] = useState(state.profile.eveningTime);

  const finish = (skipped = false) => {
    triggerHaptic('success');
    if (!skipped) {
      const w = parseFloat(weight.replace(',', '.'));
      const wa = parseFloat(waist.replace(',', '.'));
      if (Number.isFinite(w) || Number.isFinite(wa)) {
        addMeasurement({
          weightKg: Number.isFinite(w) ? w : undefined,
          waistCm: Number.isFinite(wa) ? wa : undefined,
        });
      }
      updateProfile({
        onboardingCompleted: true,
        pushupGoal,
        restDay,
        eveningTime,
      });
    } else {
      updateProfile({ onboardingCompleted: true });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D14]/95 p-4 backdrop-blur-md">
      <div className="relative flex w-full max-w-[390px] flex-col overflow-hidden rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-6 shadow-2xl">
        {/* Top bar */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/assets/exercises/icon.png"
              alt="NizamFit"
              className="h-8 w-8 rounded-xl border border-emerald-500/30 bg-[#090D14] object-cover"
            />
            <span className="text-sm font-bold tracking-tight text-slate-100">NizamFit</span>
          </div>
          <button
            type="button"
            onClick={() => finish(true)}
            className="flex items-center gap-1 rounded-full border border-[#1F2A3C] px-3 py-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-100"
          >
            Passer
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Step dots */}
        <div className="mb-6 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-emerald-400' : 'bg-[#1F2A3C]'
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-50">
                  Ton point de départ
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Optionnel — 100 % stocké sur ton téléphone, hors-ligne et sans compte.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Poids actuel (kg)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    placeholder="78.5"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3.5 py-3 text-base font-semibold text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none tabular-nums"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Tour de taille (cm)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    placeholder="88"
                    value={waist}
                    onChange={(e) => setWaist(e.target.value)}
                    className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3.5 py-3 text-base font-semibold text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none tabular-nums"
                  />
                </label>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-50">
                  Ton rythme quotidien
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Ajuste tes objectifs — modifiables à tout moment dans les réglages.
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Pompes post-prière (par série)
                    </span>
                    <span className="tabular-nums text-lg font-bold text-emerald-400">
                      {pushupGoal} reps
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={pushupGoal}
                    onChange={(e) => setPushupGoal(Number(e.target.value))}
                    className="mt-2.5 w-full accent-emerald-500"
                  />
                </div>

                <div className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-3.5">
                  <span className="text-xs font-medium text-slate-300">Jour de repos complet</span>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {DAY_NAMES.map((d) => (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => setRestDay(d.day)}
                        className={`rounded-lg py-2 text-[11px] font-semibold transition-colors ${
                          restDay === d.day
                            ? 'bg-emerald-500 text-[#090D14]'
                            : 'bg-[#131A26] text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {d.short}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[#1F2A3C] bg-[#090D14] p-3.5">
                  <span className="text-xs font-medium text-slate-300">Heure séance du soir</span>
                  <input
                    type="time"
                    value={eveningTime}
                    onChange={(e) => setEveningTime(e.target.value)}
                    className="rounded-lg border border-[#1F2A3C] bg-[#131A26] px-2.5 py-1.5 text-sm font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none tabular-nums"
                  />
                </label>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-50">
                  Prêt pour Bamako &amp; hors-ligne
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Les 5 horaires de prière sont calculés localement (méthode MWL) sans connexion internet.
                </p>
              </div>

              <div className="space-y-2 rounded-2xl border border-[#1F2A3C] bg-[#090D14] p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Ville par défaut</span>
                  <span className="font-semibold text-slate-100">{state.prayerSettings.cityName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Objectif pompes / prière</span>
                  <span className="tabular-nums font-semibold text-emerald-400">{pushupGoal} reps</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Jour de repos protégé</span>
                  <span className="font-semibold text-cyan-400">
                    {DAY_NAMES.find((d) => d.day === restDay)?.label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Séance du soir</span>
                  <span className="tabular-nums font-semibold text-amber-400">{eveningTime}</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="mt-6 flex gap-2.5">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="rounded-xl border border-[#1F2A3C] bg-[#090D14] px-4 py-3.5 text-sm font-semibold text-slate-300 transition-colors hover:text-slate-100"
            >
              Retour
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (step < 2) {
                triggerHaptic('light');
                setStep((s) => s + 1);
              } else {
                finish(false);
              }
            }}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(16,185,129,0.28)] transition-transform active:scale-[0.98]"
          >
            {step < 2 ? (
              <>
                Continuer
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Démarrer NizamFit
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
