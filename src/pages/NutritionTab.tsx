import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChefHat, Clock, Minus, Plus, Sparkles, Utensils } from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { DINNER_IDEAS, SUGAR_STEP_MESSAGES, type DinnerTag } from '../data/nutrition';
import { triggerHaptic } from '../services/native';

type FilterOption = 'Tous' | DinnerTag;

const FILTERS: FilterOption[] = ['Tous', 'Express', 'Économique', 'Sans cuisson'];

export function NutritionTab() {
  const { todayLog, setMorningSugar, toggleNutritionCheck } = useAppStore();
  const [filter, setFilter] = useState<FilterOption>('Tous');
  const [expandedId, setExpandedId] = useState<string | null>(DINNER_IDEAS[0].id);
  const [chosenDinnerId, setChosenDinnerId] = useState<string | null>(null);

  const spoons = todayLog.nutrition.morningSugarSpoons;
  const sugarMeta =
    SUGAR_STEP_MESSAGES[Math.min(3, Math.max(0, spoons))] ?? SUGAR_STEP_MESSAGES[3];

  const completedChecks =
    (spoons <= 2 ? 1 : 0) +
    (todayLog.nutrition.familyLunchControlled ? 1 : 0) +
    (todayLog.nutrition.zeroSugaryDrinks ? 1 : 0) +
    (todayLog.nutrition.lightProteinDinner ? 1 : 0);

  const filteredDinners = useMemo(
    () => (filter === 'Tous' ? DINNER_IDEAS : DINNER_IDEAS.filter((d) => d.tags.includes(filter))),
    [filter],
  );

  return (
    <div className="space-y-5 pb-8">
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Recomposition sans calcul
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Nutrition Simple</h1>
        </div>
        <div className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)] tabular-nums">
          {completedChecks}/4
        </div>
      </header>

      {/* Tactile Interactive Sugar Cubes Weaning Card */}
      <section className="card-oled bg-athletic-dots rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-white">Sucre du matin</h2>
            <p className="text-[11px] text-slate-400">Touche les morceaux pour réduire : 3 → 2 → 1 → 0</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setMorningSugar(spoons - 1);
              }}
              disabled={spoons <= 0}
              aria-label="Retirer une cuillère de sucre"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#243247] bg-[#090D14] text-slate-200 disabled:opacity-30 active:scale-90"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="tabular-nums w-7 text-center text-lg font-black text-amber-400">
              {spoons}
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setMorningSugar(spoons + 1);
              }}
              disabled={spoons >= 6}
              aria-label="Ajouter une cuillère de sucre"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#243247] bg-[#090D14] text-slate-200 disabled:opacity-30 active:scale-90"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Visual interactive sugar cubes + 0-sugar mastery */}
        <div className="grid grid-cols-4 gap-2">
          {[3, 2, 1, 0].map((val) => {
            const active = spoons === val;
            const beaten = spoons < val;
            return (
              <motion.button
                key={val}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  triggerHaptic(val === 0 ? 'success' : 'light');
                  setMorningSugar(val);
                }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border py-2.5 transition-all ${
                  active
                    ? val === 0
                      ? 'btn-emerald-glow border-emerald-300'
                      : val === 1
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : beaten
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400/80'
                      : 'border-[#243247] bg-[#090D14]/85 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-center gap-0.5 h-4">
                  {val === 0 ? (
                    <Sparkles className="h-4 w-4" />
                  ) : (
                    Array.from({ length: val }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-3 w-3 rounded-[3px] border ${
                          active
                            ? 'border-amber-200/80 bg-amber-300/75'
                            : beaten
                              ? 'border-emerald-500/40 bg-emerald-500/20'
                              : 'border-slate-600 bg-slate-700/60'
                        }`}
                      />
                    ))
                  )}
                </div>
                <span className="tabular-nums text-[11px] font-extrabold">{val} c.</span>
              </motion.button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[#1F2A3C] bg-[#090D14]/90 px-3.5 py-2.5 text-xs">
          <div className="font-bold text-slate-100">{sugarMeta.label}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">{sugarMeta.tip}</div>
        </div>
      </section>

      {/* Daily Recomposition Checklist */}
      <section className="space-y-2.5">
        <h2 className="text-base font-extrabold tracking-tight text-white">Check-list du jour</h2>
        <div className="space-y-2">
          {([
            {
              key: 'familyLunchControlled',
              title: 'Déjeuner familial maîtrisé',
              desc: 'Protéines d’abord, féculents dosés, excès d’huile évité.',
            },
            {
              key: 'zeroSugaryDrinks',
              title: 'Zéro boisson sucrée / grignotage',
              desc: 'Eau, thé/café non sucré, zéro soda ou biscuit entre les repas.',
            },
            {
              key: 'lightProteinDinner',
              title: 'Dîner léger et protéiné',
              desc: 'Assiette simple riche en protéines + légumes / crudités.',
            },
          ] as const).map((item) => {
            const checked = todayLog.nutrition[item.key];
            return (
              <motion.button
                key={item.key}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  triggerHaptic(checked ? 'light' : 'success');
                  toggleNutritionCheck(item.key);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition-all ${
                  checked
                    ? 'border border-emerald-400/40 bg-gradient-to-r from-emerald-500/[0.13] to-[#111926]'
                    : 'card-oled'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
                    checked
                      ? 'border-emerald-300 bg-emerald-400 text-[#061018] shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                      : 'border-[#243247] bg-[#090D14] text-slate-600'
                  }`}
                >
                  <Check className={`h-5 w-5 ${checked ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.8} />
                </div>
                <div className="min-w-0">
                  <div className={`text-sm font-extrabold ${checked ? 'text-emerald-200' : 'text-white'}`}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* High-Protein Low-Budget Dinner Ideas */}
      <section className="space-y-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-base font-extrabold text-white">
            <ChefHat className="h-4 w-4 text-emerald-400" />
            Dîners pas chers &amp; protéinés
          </h2>
          <p className="text-xs text-slate-400">Options réalistes du quotidien · touche pour voir la recette</p>
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setFilter(f);
              }}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                filter === f
                  ? 'btn-emerald-glow border-emerald-300'
                  : 'border-[#243247] bg-[#131A26] text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {filteredDinners.map((idea) => {
            const expanded = expandedId === idea.id;
            const isChosen = chosenDinnerId === idea.id;
            return (
              <motion.div layout key={idea.id} className="card-oled overflow-hidden rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setExpandedId(expanded ? null : idea.id);
                  }}
                  className="flex w-full items-start justify-between gap-3 p-3.5 text-left"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-emerald-500/18 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                        {idea.proteinEstimate}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#090D14] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        <Clock className="h-2.5 w-2.5" />
                        {idea.prepTime}
                      </span>
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {idea.budgetLevel}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold leading-snug text-white">{idea.title}</h3>
                  </div>
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      isChosen
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'border-[#243247] bg-[#090D14] text-slate-400'
                    }`}
                  >
                    {isChosen ? <Check className="h-4 w-4" strokeWidth={3} /> : <Utensils className="h-4 w-4" />}
                  </div>
                </button>

                {expanded && (
                  <div className="space-y-3 border-t border-[#1F2A3C] bg-[#090D14]/70 p-3.5 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Ingrédients simples
                      </span>
                      <ul className="space-y-1 text-slate-200">
                        {idea.ingredients.map((ing) => (
                          <li key={ing} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{ing}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-emerald-200/95">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="leading-relaxed">{idea.benefit}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('success');
                        setChosenDinnerId(idea.id);
                        if (!todayLog.nutrition.lightProteinDinner) {
                          toggleNutritionCheck('lightProteinDinner');
                        }
                      }}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-all active:scale-95 ${
                        isChosen
                          ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                          : 'btn-emerald-glow'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                      {isChosen ? 'Validé pour ton dîner ce soir ✓' : 'Choisir ce dîner & valider la check-list'}
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
