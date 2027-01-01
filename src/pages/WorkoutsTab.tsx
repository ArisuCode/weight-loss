import { useState } from 'react';
import { Footprints, Layers, Minus, Play, Plus, Sparkles, Timer, Volume2 } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { CardioMode } from '../store/types';
import {
  RENFO_CHAMBRE_BLOCKS,
  RENFO_TOTAL_MINUTES,
  getEffectiveDuration,
  getEffectiveReps,
} from '../data/workouts';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { triggerHaptic } from '../services/native';
import { unlockAudio } from '../services/audio';

interface WorkoutsTabProps {
  onStartStrength: () => void;
  onStartCardio: (config: { mode: CardioMode; effortSec: number; restSec: number; rounds: number }) => void;
}

export function WorkoutsTab({ onStartStrength, onStartCardio }: WorkoutsTabProps) {
  const { state } = useAppStore();
  const [subTab, setSubTab] = useState<'strength' | 'cardio'>('strength');

  // Cardio config state
  const [cardioMode, setCardioMode] = useState<CardioMode>('intervals');
  const [effortSec, setEffortSec] = useState(40);
  const [restSec, setRestSec] = useState(20);
  const [rounds, setRounds] = useState(8);

  const hasAnyOverload = Object.entries(state.progressionOverrides).some(
    ([k, v]) => k !== '_global' && ((v.bonusReps ?? 0) > 0 || (v.bonusSec ?? 0) > 0),
  );

  return (
    <div className="space-y-5 pb-6">
      <header className="pt-1">
        <h1 className="text-xl font-bold tracking-tight text-slate-50">Séances</h1>
        <p className="text-xs text-slate-400">Coach interactif plein écran, audio &amp; Wake Lock</p>
      </header>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setSubTab('strength');
          }}
          className={`rounded-xl py-2.5 text-xs font-bold transition-colors ${
            subTab === 'strength'
              ? 'bg-emerald-500 text-[#090D14]'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Renfo Chambre
        </button>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setSubTab('cardio');
          }}
          className={`rounded-xl py-2.5 text-xs font-bold transition-colors ${
            subTab === 'cardio'
              ? 'bg-cyan-500 text-[#090D14]'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Cardio / Course
        </button>
      </div>

      {subTab === 'strength' ? (
        <div className="space-y-4">
          {/* Hero Launch Card */}
          <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-[#131A26] p-4">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-emerald-500/15 blur-2xl" />
            <div className="relative space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-300">
                  <Timer className="h-3 w-3" /> {RENFO_TOTAL_MINUTES} min
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#090D14] px-2.5 py-0.5 text-slate-300 border border-[#1F2A3C]">
                  <Layers className="h-3 w-3 text-cyan-400" /> 5 blocs · Sans sauts
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#090D14] px-2.5 py-0.5 text-slate-300 border border-[#1F2A3C]">
                  <Volume2 className="h-3 w-3 text-amber-400" /> Tempo &amp; Voix FR
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-50">
                  Renfo Chambre Silencieux
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Cible Jambes, Dos &amp; Abdos profonds. Zéro impact au sol, idéal en soirée.
                </p>
              </div>

              {hasAnyOverload && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Surcharge progressive active sur tes séries !</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  triggerHaptic('medium');
                  onStartStrength();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(16,185,129,0.28)] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                Lancer le coach plein écran
              </button>
            </div>
          </div>

          {/* 5 Blocks Overview */}
          <div className="space-y-3">
            {RENFO_CHAMBRE_BLOCKS.map((block, idx) => (
              <div
                key={block.id}
                className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold ${
                          block.accent === 'emerald'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : block.accent === 'amber'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <h3 className="text-sm font-bold text-slate-100">{block.title}</h3>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{block.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="tabular-nums text-xs font-bold text-slate-200">
                      {block.rounds > 1 ? `${block.rounds} tours` : `${block.estimatedMinutes} min`}
                    </div>
                    {block.restBetweenRoundsSec > 0 && (
                      <div className="tabular-nums text-[10px] text-slate-400">
                        Repos {block.restBetweenRoundsSec}s
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {block.exercises.map((ex) => {
                    const target =
                      ex.mode === 'reps'
                        ? `${getEffectiveReps(ex, state.progressionOverrides)} reps${ex.repsLabel ? ` (${ex.repsLabel})` : ''}`
                        : `${getEffectiveDuration(ex, state.progressionOverrides)}s`;
                    const hasBonus =
                      (state.progressionOverrides[ex.id]?.bonusReps ?? 0) > 0 ||
                      (state.progressionOverrides[ex.id]?.bonusSec ?? 0) > 0;

                    return (
                      <div
                        key={ex.id}
                        className="flex items-center gap-3 rounded-xl border border-[#1F2A3C]/80 bg-[#090D14]/80 p-2"
                      >
                        <ExerciseVisual visualKey={ex.visualKey} alt={ex.name} size="sm" className="shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-slate-100">
                              {ex.name}
                            </span>
                            {hasBonus && (
                              <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                +prog
                              </span>
                            )}
                          </div>
                          <div className="tabular-nums text-[11px] font-medium text-emerald-400">
                            {target}
                            {ex.tempo ? ` · ${ex.tempo.label}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Cardio mode picker */}
          <div className="space-y-2.5">
            {([
              {
                id: 'brisk_walk',
                title: 'Marche rapide',
                desc: 'Allure soutenue, idéal récupération & perte de gras durable.',
              },
              {
                id: 'jogging',
                title: 'Footing',
                desc: 'Endurance fondamentale à rythme respiratoire confortable.',
              },
              {
                id: 'intervals',
                title: 'Fractionné',
                desc: 'Alternance effort / récup personnalisable avec bips audio.',
              },
            ] as { id: CardioMode; title: string; desc: string }[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCardioMode(m.id);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                  cardioMode === m.id
                    ? 'border-cyan-400/60 bg-cyan-500/10'
                    : 'border-[#1F2A3C] bg-[#131A26]'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    cardioMode === m.id ? 'bg-cyan-500/25 text-cyan-300' : 'bg-[#090D14] text-slate-400'
                  }`}
                >
                  <Footprints className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-100">{m.title}</div>
                  <div className="text-xs text-slate-400">{m.desc}</div>
                </div>
              </button>
            ))}
          </div>

          {cardioMode === 'intervals' && (
            <div className="rounded-2xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Réglages du fractionné
              </div>
              <NumberRow label="Effort (secondes)" value={`${effortSec}s`} onDec={() => setEffortSec((v) => Math.max(15, v - 5))} onInc={() => setEffortSec((v) => Math.min(180, v + 5))} />
              <NumberRow label="Récupération (secondes)" value={`${restSec}s`} onDec={() => setRestSec((v) => Math.max(10, v - 5))} onInc={() => setRestSec((v) => Math.min(120, v + 5))} />
              <NumberRow label="Nombre de tours" value={`${rounds}`} onDec={() => setRounds((v) => Math.max(2, v - 1))} onInc={() => setRounds((v) => Math.min(20, v + 1))} />
              <div className="rounded-xl bg-[#090D14] px-3 py-2 text-center text-xs text-slate-400 tabular-nums">
                Durée estimée :{' '}
                <span className="font-bold text-cyan-300">
                  {Math.round(((effortSec + restSec) * rounds - restSec) / 60)} min
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              unlockAudio();
              triggerHaptic('medium');
              onStartCardio({ mode: cardioMode, effortSec, restSec, rounds });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-500 py-4 text-sm font-bold text-[#090D14] shadow-[0_0_24px_rgba(6,182,212,0.25)] active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Démarrer le chrono cardio
          </button>
        </div>
      )}
    </div>
  );
}

function NumberRow({
  label,
  value,
  onDec,
  onInc,
}: {
  label: string;
  value: string;
  onDec: () => void;
  onInc: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDec}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2A3C] bg-[#090D14] text-slate-300"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="tabular-nums w-11 text-center text-sm font-bold text-slate-100">{value}</span>
        <button
          type="button"
          onClick={onInc}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2A3C] bg-[#090D14] text-slate-300"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
