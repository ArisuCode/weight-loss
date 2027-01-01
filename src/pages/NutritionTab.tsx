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
    <div className="space-y-5 pb-6">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Nutrition Simple</h1>
          <p className="text-xs font-medium text-slate-400">Zéro comptage pénible · habitudes durables</p>
        </div>
        <div className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.2)] tabular-nums">
          {completedChecks}/4
        </div>
      </header>

      {/* Morning Sugar Progressive Stepper */}
      <section className="card-oled rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">Sucre du matin</h2>
            <p className="text-[11px] text-slate-400">Objectif progressif : 3 → 2 → 1 → 0 cuillère</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setMorningSugar(spoons - 1);
              }}
              disabled={spoons <= 0}
              aria-label="Retirer une cuillère de sucre"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#090D14] text-slate-200 disabled:opacity-30 active:scale-90"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="tabular-nums w-8 text-center text-xl font-extrabold text-amber-400">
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
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F2A3C] bg-[#090D14] text-slate-200 disabled:opacity-30 active:scale-90"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Visual 3 -> 2 -> 1 -> 0 gauge */}
        <div className="grid grid-cols-4 gap-1.5">
          {[3, 2, 1, 0].map((val) => {
            const active = spoons === val;
            const passed = spoons < val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMorningSugar(val);
                }}
                className={`rounded-xl border py-2 text-center text-xs font-bold tabular-nums transition-all ${
                  active
                    ? val === 0
                      ? 'border-emerald-400 bg-emerald-500 text-[#090D14]'
                      : val === 1
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : passed
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400/80'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-500'
                }`}
              >
                {val} c.
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#090D14] px-3 py-2 text-xs">
          <div className="font-semibold text-slate-200">{sugarMeta.label}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">{sugarMeta.tip}</div>
        </div>
      </section>

      {/* Daily Recomposition Checklist */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold tracking-tight text-slate-100">Check-list du jour</h2>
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
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  triggerHaptic(checked ? 'light' : 'success');
                  toggleNutritionCheck(item.key);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] ${
                  checked
                    ? 'border-emerald-500/40 bg-emerald-500/[0.08]'
                    : 'border-[#1F2A3C] bg-[#131A26]'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
                    checked
                      ? 'border-emerald-400 bg-emerald-500 text-[#090D14]'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-600'
                  }`}
                >
                  <Check className={`h-5 w-5 ${checked ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.6} />
                </div>
                <div className="min-w-0">
                  <div className={`text-sm font-bold ${checked ? 'text-emerald-200' : 'text-slate-100'}`}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* High-Protein Low-Budget Dinner Ideas */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-100">
              <ChefHat className="h-4 w-4 text-emerald-400" />
              Dîners pas chers &amp; protéinés
            </h2>
            <p className="text-xs text-slate-400">Options réalistes du quotidien</p>
          </div>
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
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                filter === f
                  ? 'border-emerald-400 bg-emerald-500 text-[#090D14]'
                  : 'border-[#1F2A3C] bg-[#131A26] text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-2.5">
          {filteredDinners.map((idea) => {
            const expanded = expandedId === idea.id;
            return (
              <motion.div
                layout
                key={idea.id}
                className="card-oled overflow-hidden rounded-2xl"
              >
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
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        {idea.proteinEstimate}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#090D14] px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        <Clock className="h-2.5 w-2.5" />
                        {idea.prepTime}
                      </span>
                      <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        {idea.budgetLevel}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold leading-snug text-slate-100">{idea.title}</h3>
                  </div>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#090D14] text-slate-400">
                    <Utensils className="h-4 w-4" />
                  </div>
                </button>

                {expanded && (
                  <div className="space-y-2.5 border-t border-[#1F2A3C] bg-[#090D14]/60 p-3.5 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Ingrédients simples
                      </span>
                      <ul className="space-y-1 text-slate-300">
                        {idea.ingredients.map((ing) => (
                          <li key={ing} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{ing}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5 text-emerald-200/90">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="leading-relaxed">{idea.benefit}</span>
                    </div>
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
