import { useState } from 'react';
import { ChevronRight, Footprints, HelpCircle, Layers, Minus, Play, Plus, Sparkles, Timer, Volume2 } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import type { CardioMode } from '../store/types';
import {
  RENFO_CHAMBRE_BLOCKS,
  RENFO_TOTAL_MINUTES,
  getEffectiveDuration,
  getEffectiveReps,
  type ExerciseVisualKey,
  type TempoConfig,
} from '../data/workouts';
import { ExerciseVisual } from '../components/ExerciseVisual';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';
import { triggerHaptic } from '../services/native';
import { unlockAudio } from '../services/audio';

interface WorkoutsTabProps {
  onStartStrength: () => void;
  onStartCardio: (config: { mode: CardioMode; effortSec: number; restSec: number; rounds: number }) => void;
}

export function WorkoutsTab({ onStartStrength, onStartCardio }: WorkoutsTabProps) {
  const { state } = useAppStore();
  const [subTab, setSubTab] = useState<'strength' | 'cardio'>('strength');
  const [guideSpec, setGuideSpec] = useState<{
    visualKey: ExerciseVisualKey;
    tempo?: TempoConfig;
    mirror?: boolean;
  } | null>(null);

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
        <h1 className="text-2xl font-extrabold tracking-tight text-white">Séances</h1>
        <p className="text-xs font-medium text-slate-400">Coach interactif plein écran · audio &amp; Wake Lock</p>
      </header>

      {/* Mode Switcher */}
      <div className="card-oled grid grid-cols-2 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setSubTab('strength');
          }}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            subTab === 'strength'
              ? 'btn-emerald-glow'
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
          className={`rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            subTab === 'cardio'
              ? 'btn-cyan-glow'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Cardio / Course
        </button>
      </div>

      {subTab === 'strength' ? (
        <div className="space-y-4">
          {/* Flagship Hero Launch Card */}
          <div className="card-hero-emerald relative overflow-hidden rounded-3xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-emerald-200">
                    <Timer className="h-3 w-3" /> {RENFO_TOTAL_MINUTES} min
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#090D14]/75 px-2.5 py-0.5 text-cyan-200 border border-white/10">
                    <Layers className="h-3 w-3" /> 0 saut
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#090D14]/75 px-2.5 py-0.5 text-amber-200 border border-white/10">
                    <Volume2 className="h-3 w-3" /> Voix FR
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-white">
                    Renfo Chambre Silencieux
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    5 blocs complets Jambes, Dos &amp; Abdos profonds, tempo contrôlé et surcharge progressive.
                  </p>
                </div>
              </div>
            </div>

            {/* Visual preview strip of key movements */}
            <div className="grid grid-cols-4 gap-2">
              <ExerciseVisual visualKey="bulgarian_squat" alt="Squats bulgares" size="sm" className="!w-full !h-18" />
              <ExerciseVisual visualKey="glute_bridge" alt="Pont fessier" size="sm" className="!w-full !h-18" />
              <ExerciseVisual visualKey="superman_pull" alt="Tirages Superman" size="sm" className="!w-full !h-18" />
              <ExerciseVisual visualKey="plank" alt="Planche active" size="sm" className="!w-full !h-18" />
            </div>

            {hasAnyOverload && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" />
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
              className="btn-emerald-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-current" />
              Lancer le coach plein écran
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 5 Structured Blocks */}
          <div className="space-y-3.5">
            {RENFO_CHAMBRE_BLOCKS.map((block, idx) => (
              <div key={block.id} className="card-oled rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold ${
                          block.accent === 'emerald'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : block.accent === 'amber'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                              : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <h3 className="text-sm font-extrabold text-white">{block.title}</h3>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{block.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="tabular-nums rounded-lg bg-[#090D14]/85 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300 border border-emerald-500/25">
                      {block.rounds > 1 ? `Circuit ×${block.rounds}` : `${block.estimatedMinutes} min`}
                    </div>
                    {block.restBetweenRoundsSec > 0 && (
                      <div className="tabular-nums mt-0.5 text-[10px] font-medium text-slate-400">
                        Repos {block.restBetweenRoundsSec}s / tour
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {block.exercises.map((ex) => {
                    const target =
                      ex.mode === 'reps'
                        ? `${getEffectiveReps(ex, state.progressionOverrides)} reps${ex.repsLabel ? ` (${ex.repsLabel})` : ''}`
                        : `${getEffectiveDuration(ex, state.progressionOverrides)}s`;
                    const hasBonus =
                      (state.progressionOverrides[ex.id]?.bonusReps ?? 0) > 0 ||
                      (state.progressionOverrides[ex.id]?.bonusSec ?? 0) > 0;

                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setGuideSpec({
                            visualKey: ex.visualKey,
                            tempo: ex.tempo,
                            mirror: ex.id === 'quad_stretch_right',
                          });
                        }}
                        className="flex w-full items-center gap-3 rounded-2xl border border-[#223044] bg-[#0B111C] p-2.5 text-left transition-colors hover:border-emerald-400/40 active:scale-[0.99]"
                      >
                        <ExerciseVisual
                          visualKey={ex.visualKey}
                          alt={ex.name}
                          size="sm"
                          mirror={ex.id === 'quad_stretch_right'}
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-slate-100">
                              {ex.name}
                            </span>
                            {hasBonus && (
                              <span className="shrink-0 rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-300">
                                +PROG
                              </span>
                            )}
                          </div>
                          <div className="tabular-nums text-xs font-bold text-emerald-400">
                            {target}
                          </div>
                          {ex.tempo && (
                            <div className="text-[11px] font-medium text-cyan-300/85">
                              Tempo · {ex.tempo.label}
                            </div>
                          )}
                        </div>
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#243247] bg-[#131A26] text-slate-400">
                          <HelpCircle className="h-4 w-4" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2.5">
            {([
              {
                id: 'brisk_walk',
                title: 'Marche rapide',
                desc: 'Allure soutenue + suivi carte GPS, distance (m/km) et tracé.',
              },
              {
                id: 'jogging',
                title: 'Footing',
                desc: 'Endurance fondamentale avec carte en direct, allure et tracé.',
              },
              {
                id: 'intervals',
                title: 'Fractionné',
                desc: 'Alternance effort / récup personnalisable + carte GPS & bips.',
              },
            ] as { id: CardioMode; title: string; desc: string }[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCardioMode(m.id);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl p-4 text-left transition-all ${
                  cardioMode === m.id
                    ? 'card-hero-cyan'
                    : 'card-oled'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                    cardioMode === m.id
                      ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/35'
                      : 'bg-[#090D14] text-slate-400 border border-[#243247]'
                  }`}
                >
                  <Footprints className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white">{m.title}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{m.desc}</div>
                </div>
              </button>
            ))}
          </div>

          {cardioMode === 'intervals' && (
            <div className="card-oled rounded-3xl p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                Réglages du fractionné
              </div>
              <NumberRow
                label="Effort (secondes)"
                value={`${effortSec}s`}
                onDec={() => setEffortSec((v) => Math.max(15, v - 5))}
                onInc={() => setEffortSec((v) => Math.min(180, v + 5))}
              />
              <NumberRow
                label="Récupération (secondes)"
                value={`${restSec}s`}
                onDec={() => setRestSec((v) => Math.max(10, v - 5))}
                onInc={() => setRestSec((v) => Math.min(120, v + 5))}
              />
              <NumberRow
                label="Nombre de tours"
                value={`${rounds}`}
                onDec={() => setRounds((v) => Math.max(2, v - 1))}
                onInc={() => setRounds((v) => Math.min(20, v + 1))}
              />
              <div className="rounded-xl bg-[#090D14] px-3 py-2 text-center text-xs text-slate-400 tabular-nums">
                Durée estimée :{' '}
                <span className="font-extrabold text-cyan-300">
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
            className="btn-cyan-glow flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-extrabold active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Démarrer le chrono cardio
          </button>
        </div>
      )}

      {guideSpec && (
        <ExerciseGuideModal
          visualKey={guideSpec.visualKey}
          tempo={guideSpec.tempo}
          mirror={guideSpec.mirror}
          onClose={() => setGuideSpec(null)}
        />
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
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#243247] bg-[#090D14] text-slate-200"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="tabular-nums w-11 text-center text-sm font-extrabold text-white">{value}</span>
        <button
          type="button"
          onClick={onInc}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#243247] bg-[#090D14] text-slate-200"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
