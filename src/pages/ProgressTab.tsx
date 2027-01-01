import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Download,
  Flame,
  History,
  Map as MapIcon,
  MapPin,
  Music2,
  Plus,
  RotateCcw,
  Settings,
  Timer,
  Trash2,
  TrendingDown,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/AppStoreContext';
import { useMusic } from '../store/MusicContext';
import type { DayOfWeek, PlannedSessionType, PrayerMethodId, WorkoutSessionRecord } from '../store/types';
import { exportStateJson, importStateJson, toLocalDateKey } from '../store/storage';
import { CITY_PRESETS, PRAYER_METHOD_LABELS } from '../services/prayer';
import { scheduleAllNotifications, triggerHaptic } from '../services/native';
import { formatDistance, formatPace } from '../services/gps';
import { ActivityHeatmap } from '../components/ActivityHeatmap';
import { formatClock } from '../components/CircularTimer';
import { RouteMap } from '../components/RouteMap';

interface ProgressTabProps {
  onOpenOnboarding: () => void;
}

const WEEK_DAYS: { day: DayOfWeek; label: string }[] = [
  { day: 1, label: 'Lun' },
  { day: 2, label: 'Mar' },
  { day: 3, label: 'Mer' },
  { day: 4, label: 'Jeu' },
  { day: 5, label: 'Ven' },
  { day: 6, label: 'Sam' },
  { day: 0, label: 'Dim' },
];

const SESSION_TYPE_LABELS: Record<PlannedSessionType, string> = {
  strength: 'Renfo',
  cardio: 'Cardio',
  rest: 'Repos',
};

export function ProgressTab({ onOpenOnboarding }: ProgressTabProps) {
  const {
    state,
    stats,
    addMeasurement,
    deleteMeasurement,
    updateProfile,
    updatePrayerSettings,
    updateScheduleDay,
    updateAudioSettings,
    replaceFullState,
    resetAllData,
  } = useAppStore();
  const {
    tracks: musicTracks,
    mode: musicMode,
    volume: musicVolume,
    switchOnExerciseChange,
    openLibrary: openMusicLibrary,
    setMode: setMusicMode,
    setVolume: setMusicVolume,
    setSwitchOnExerciseChange,
  } = useMusic();

  const [subTab, setSubTab] = useState<'progress' | 'settings'>('progress');
  const [chartMode, setChartMode] = useState<'weight' | 'waist' | 'both'>('weight');
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutSessionRecord | null>(null);

  // Quick measurement form
  const [measureDate, setMeasureDate] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [measureMsg, setMeasureMsg] = useState<string | null>(null);

  // Settings feedback
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const chartData = useMemo(() => {
    return state.measurements.map((m) => ({
      dateLabel: new Date(`${m.date}T12:00:00`).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
      }),
      weightKg: m.weightKg ?? null,
      waistCm: m.waistCm ?? null,
    }));
  }, [state.measurements]);

  const showSettingsFeedback = (msg: string) => {
    setSettingsMsg(msg);
    window.setTimeout(() => setSettingsMsg(null), 4000);
  };

  const handleAddMeasurement = () => {
    const w = parseFloat(weightInput.replace(',', '.'));
    const wa = parseFloat(waistInput.replace(',', '.'));
    if (!Number.isFinite(w) && !Number.isFinite(wa)) return;
    triggerHaptic('success');
    addMeasurement({
      date: measureDate || undefined,
      weightKg: Number.isFinite(w) ? w : undefined,
      waistCm: Number.isFinite(wa) ? wa : undefined,
    });
    setWeightInput('');
    setWaistInput('');
    setMeasureDate('');
    setMeasureMsg('Mesure enregistrée !');
    window.setTimeout(() => setMeasureMsg(null), 2500);
  };

  const handleExportJson = () => {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nizamfit-backup-${toLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    triggerHaptic('success');
    showSettingsFeedback('Sauvegarde JSON téléchargée.');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStateJson(String(reader.result ?? ''));
      if (res.ok) {
        replaceFullState(res.state);
        triggerHaptic('success');
        showSettingsFeedback('Données restaurées avec succès !');
      } else {
        showSettingsFeedback(res.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveNotifs = async () => {
    const res = await scheduleAllNotifications(state);
    triggerHaptic(res.ok ? 'success' : 'medium');
    showSettingsFeedback(res.message);
  };

  const handleReset = () => {
    if (confirmResetStep === 0) {
      setConfirmResetStep(1);
      window.setTimeout(() => setConfirmResetStep(0), 5000);
      return;
    }
    triggerHaptic('heavy');
    resetAllData();
    setConfirmResetStep(0);
    showSettingsFeedback('Toutes les données locales ont été réinitialisées.');
  };

  return (
    <div className="space-y-5 pb-6">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {subTab === 'progress' ? 'Progrès' : 'Paramètres'}
          </h1>
          <p className="text-xs font-medium text-slate-400">
            {subTab === 'progress'
              ? 'Tendances, volume & assiduité'
              : 'Planning, prières, rappels & sauvegarde'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setSubTab((t) => (t === 'progress' ? 'settings' : 'progress'));
          }}
          className="card-oled flex h-10 w-10 items-center justify-center rounded-xl text-slate-200"
          aria-label="Basculer entre Progrès et Paramètres"
        >
          {subTab === 'progress' ? <Settings className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
        </button>
      </header>

      {/* Sub-tabs */}
      <div className="card-oled grid grid-cols-2 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => setSubTab('progress')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            subTab === 'progress' ? 'btn-emerald-glow' : 'text-slate-400'
          }`}
        >
          Progrès
        </button>
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition-all ${
            subTab === 'settings' ? 'btn-emerald-glow' : 'text-slate-400'
          }`}
        >
          Réglages
        </button>
      </div>

      {subTab === 'progress' ? (
        <div className="space-y-4">
          {/* KPI Summary Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="card-oled rounded-2xl p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Pompes (7j / 30j)</div>
              <div className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-400">
                {stats.weeklyPushups}
                <span className="text-xs font-semibold text-slate-400"> / {stats.monthlyPushups}</span>
              </div>
            </div>
            <div className="card-oled rounded-2xl p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Séances complétées</div>
              <div className="tabular-nums mt-1 flex items-center gap-2 text-2xl font-extrabold text-cyan-400">
                {stats.totalWorkouts}
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                  <Flame className="h-3 w-3" /> {stats.streak}j
                </span>
              </div>
            </div>
            <div className="card-oled rounded-2xl p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Poids actuel</div>
              <div className="tabular-nums mt-1 flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-white">
                  {stats.latestWeightKg !== null ? `${stats.latestWeightKg} kg` : '—'}
                </span>
                {stats.weightDelta30d !== null && (
                  <span
                    className={`text-xs font-bold ${
                      stats.weightDelta30d <= 0 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {stats.weightDelta30d > 0 ? `+${stats.weightDelta30d}` : stats.weightDelta30d} kg
                  </span>
                )}
              </div>
            </div>
            <div className="card-oled rounded-2xl p-3.5">
              <div className="text-[11px] font-medium text-slate-400">Tour de taille</div>
              <div className="tabular-nums mt-1 flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-white">
                  {stats.latestWaistCm !== null ? `${stats.latestWaistCm} cm` : '—'}
                </span>
                {stats.waistDelta30d !== null && (
                  <span
                    className={`text-xs font-bold ${
                      stats.waistDelta30d <= 0 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {stats.waistDelta30d > 0 ? `+${stats.waistDelta30d}` : stats.waistDelta30d} cm
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Recharts AreaChart Card */}
          <section className="card-oled rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-100">Évolution (30 jours)</h2>
              <div className="flex rounded-lg bg-[#090D14] p-0.5 text-[11px]">
                {([
                  { id: 'weight', label: 'Poids' },
                  { id: 'waist', label: 'Taille' },
                  { id: 'both', label: 'Les 2' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChartMode(m.id)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      chartMode === m.id ? 'bg-[#1F2A3C] text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {chartData.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[#1F2A3C] bg-[#090D14]/60 px-4 text-center">
                <TrendingDown className="mb-2 h-7 w-7 text-slate-600" />
                <p className="text-xs font-medium text-slate-300">Aucune mesure enregistrée</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Pesée conseillée 1×/semaine à jeun · Tour de taille 1×/2 semaines.
                </p>
              </div>
            ) : (
              <div className="h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10B981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="waistAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1F2A3C" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="dateLabel"
                      stroke="#64748B"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      stroke="#64748B"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      domain={['auto', 'auto']}
                    />
                    {chartMode === 'both' && (
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        stroke="#06B6D4"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        domain={['auto', 'auto']}
                      />
                    )}
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#090D14',
                        borderColor: '#26344A',
                        borderRadius: '14px',
                        fontSize: '12px',
                        color: '#F1F5F9',
                      }}
                    />
                    {(chartMode === 'weight' || chartMode === 'both') && (
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="weightKg"
                        name="Poids (kg)"
                        stroke="#10B981"
                        strokeWidth={2.6}
                        fill="url(#weightAreaGrad)"
                        dot={{ fill: '#10B981', r: 4, strokeWidth: 2, stroke: '#090D14' }}
                        activeDot={{ r: 6 }}
                        connectNulls
                      />
                    )}
                    {(chartMode === 'waist' || chartMode === 'both') && (
                      <Area
                        yAxisId={chartMode === 'both' ? 'right' : 'left'}
                        type="monotone"
                        dataKey="waistCm"
                        name="Tour de taille (cm)"
                        stroke="#06B6D4"
                        strokeWidth={2.6}
                        fill="url(#waistAreaGrad)"
                        dot={{ fill: '#06B6D4', r: 4, strokeWidth: 2, stroke: '#090D14' }}
                        activeDot={{ r: 6 }}
                        connectNulls
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Quick add measurement */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="Poids kg"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2.5 text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none tabular-nums"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  placeholder="Taille cm"
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2.5 text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleAddMeasurement}
                  aria-label="Ajouter la mesure"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-[#090D14] active:scale-90"
                >
                  <Plus className="h-5 w-5" strokeWidth={2.6} />
                </button>
              </div>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>Date de la mesure (défaut : aujourd’hui)</span>
                <input
                  type="date"
                  value={measureDate}
                  onChange={(e) => setMeasureDate(e.target.value)}
                  className="rounded-lg border border-[#1F2A3C] bg-[#090D14] px-2 py-1 text-[11px] text-slate-200 focus:border-emerald-500 focus:outline-none tabular-nums"
                />
              </label>
            </div>
            {measureMsg && (
              <p className="text-center text-xs font-semibold text-emerald-400">{measureMsg}</p>
            )}

            {state.measurements.length > 0 && (
              <div className="max-h-36 space-y-1.5 overflow-y-auto pt-1">
                {[...state.measurements].reverse().slice(0, 6).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl bg-[#090D14]/80 px-3 py-2 text-xs"
                  >
                    <span className="text-slate-400 tabular-nums">{m.date}</span>
                    <div className="flex items-center gap-3">
                      {m.weightKg !== undefined && (
                        <span className="font-semibold text-emerald-300 tabular-nums">{m.weightKg} kg</span>
                      )}
                      {m.waistCm !== undefined && (
                        <span className="font-semibold text-cyan-300 tabular-nums">{m.waistCm} cm</span>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteMeasurement(m.id)}
                        aria-label="Supprimer mesure"
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Heatmap */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-100">Calendrier d’assiduité</h2>
            <ActivityHeatmap days={stats.heatmapDays} />
          </section>

          {/* Recent workouts */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <History className="h-4 w-4 text-emerald-400" />
              Dernières séances
            </h2>
            {state.workoutHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                Tes séances Renfo Chambre et Cardio apparaîtront ici automatiquement.
              </p>
            ) : (
              <div className="space-y-2">
                {state.workoutHistory.slice(0, 8).map((w) => {
                  const hasRoute = Boolean(w.route && w.route.length >= 2);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        if (hasRoute) {
                          triggerHaptic('light');
                          setSelectedWorkout(w);
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border border-[#1F2A3C]/70 bg-[#090D14]/70 px-3 py-2.5 text-left text-xs ${
                        hasRoute ? 'transition-colors hover:border-emerald-400/40 active:scale-[0.99]' : 'cursor-default'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-semibold text-slate-100">{w.title}</span>
                          {hasRoute && <MapIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {w.date} · {formatClock(w.durationSec)}
                          {w.type === 'cardio' && (
                            <span className="font-semibold text-emerald-300">
                              {' '}
                              · {formatDistance(w.distanceMeters ?? 0)}
                            </span>
                          )}
                          {w.avgPaceSecPerKm ? ` · ${formatPace(w.avgPaceSecPerKm)}/km` : ''}
                          {w.addedWeightKg ? ` · +${w.addedWeightKg} kg` : ''}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          w.difficulty === 'easy'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : w.difficulty === 'hard'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-cyan-500/15 text-cyan-300'
                        }`}
                      >
                        {w.difficulty === 'easy' ? 'Facile' : w.difficulty === 'hard' ? 'Dur' : 'Parfait'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {settingsMsg && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
              {settingsMsg}
            </div>
          )}

          {/* Objectives */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-100">Objectifs quotidiens</h2>
            <SettingNumber
              label="Pompes post-prière"
              value={state.profile.pushupGoal}
              unit="reps"
              min={10}
              max={100}
              step={5}
              onChange={(v) => updateProfile({ pushupGoal: v })}
            />
            <SettingNumber
              label="Squats Dhuhr"
              value={state.profile.squatGoal}
              unit="reps"
              min={10}
              max={100}
              step={5}
              onChange={(v) => updateProfile({ squatGoal: v })}
            />
            <SettingNumber
              label="Gainage Maghrib"
              value={state.profile.plankGoalSec}
              unit="sec"
              min={20}
              max={180}
              step={5}
              onChange={(v) => updateProfile({ plankGoalSec: v })}
            />
            <SettingNumber
              label="Hydratation"
              value={state.profile.waterGoalMl}
              unit="ml"
              min={1500}
              max={5000}
              step={250}
              onChange={(v) => updateProfile({ waterGoalMl: v })}
            />
            <label className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-slate-300">Heure séance du soir</span>
              <input
                type="time"
                value={state.profile.eveningTime}
                onChange={(e) => updateProfile({ eveningTime: e.target.value })}
                className="rounded-lg border border-[#1F2A3C] bg-[#090D14] px-2.5 py-1.5 text-xs font-semibold text-slate-100 tabular-nums"
              />
            </label>
          </section>

          {/* Workout Player Get-Ready Countdown */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <Timer className="h-4 w-4 text-emerald-400" />
                Préparation avant départ
              </h2>
              <span className="tabular-nums rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {state.audioSettings.prepCountdownSec}s
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Compte à rebours « Prépare-toi » au lancement d’une séance et avant chaque exercice chronométré.
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {([3, 5, 10] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    updateAudioSettings({ prepCountdownSec: sec });
                  }}
                  className={`rounded-xl border py-2 text-xs font-bold tabular-nums transition-colors ${
                    state.audioSettings.prepCountdownSec === sec
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-400'
                  }`}
                >
                  {sec}s{sec === 3 ? ' (défaut)' : ''}
                </button>
              ))}
            </div>
          </section>

          {/* Weekly schedule */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-100">Planning hebdomadaire</h2>
            <div className="space-y-2">
              {WEEK_DAYS.map(({ day, label }) => {
                const current = state.weeklySchedule[day];
                return (
                  <div key={day} className="flex items-center justify-between gap-2">
                    <span className="w-10 text-xs font-semibold text-slate-300">{label}</span>
                    <div className="grid flex-1 grid-cols-3 gap-1">
                      {(['strength', 'cardio', 'rest'] as PlannedSessionType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            updateScheduleDay(day, t);
                            if (t === 'rest') updateProfile({ restDay: day });
                          }}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                            current === t
                              ? t === 'strength'
                                ? 'bg-emerald-500 text-[#090D14]'
                                : t === 'cardio'
                                  ? 'bg-cyan-500 text-[#090D14]'
                                  : 'bg-amber-500 text-[#090D14]'
                              : 'bg-[#090D14] text-slate-400'
                          }`}
                        >
                          {SESSION_TYPE_LABELS[t]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Prayer city & coordinates */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <MapPin className="h-4 w-4 text-emerald-400" />
              Horaires de prière (hors-ligne)
            </h2>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Ville préconfigurée</span>
              <select
                value={CITY_PRESETS.some((c) => c.name === state.prayerSettings.cityName) ? state.prayerSettings.cityName : '__custom__'}
                onChange={(e) => {
                  const preset = CITY_PRESETS.find((c) => c.name === e.target.value);
                  if (preset) {
                    updatePrayerSettings({
                      cityName: preset.name,
                      latitude: preset.latitude,
                      longitude: preset.longitude,
                      method: preset.defaultMethod,
                    });
                  }
                }}
                className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2.5 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {CITY_PRESETS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.country})
                  </option>
                ))}
                <option value="__custom__">Coordonnées personnalisées</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Latitude</span>
                <input
                  type="number"
                  step="0.0001"
                  value={state.prayerSettings.latitude}
                  onChange={(e) =>
                    updatePrayerSettings({
                      latitude: parseFloat(e.target.value) || 0,
                      cityName: 'Personnalisé',
                    })
                  }
                  className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2 text-xs text-slate-100 tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Longitude</span>
                <input
                  type="number"
                  step="0.0001"
                  value={state.prayerSettings.longitude}
                  onChange={(e) =>
                    updatePrayerSettings({
                      longitude: parseFloat(e.target.value) || 0,
                      cityName: 'Personnalisé',
                    })
                  }
                  className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2 text-xs text-slate-100 tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Méthode de calcul</span>
              <select
                value={state.prayerSettings.method}
                onChange={(e) =>
                  updatePrayerSettings({ method: e.target.value as PrayerMethodId })
                }
                className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] px-3 py-2.5 text-xs text-slate-100"
              >
                {Object.entries(PRAYER_METHOD_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </section>

          {/* Local Music Engine (SoundEngine) */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <Music2 className="h-4 w-4 text-emerald-400" />
                Musique locale (SoundEngine)
              </h2>
              <span className="tabular-nums rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                {musicTracks.length} titre{musicTracks.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'shuffle5', label: '5-Aléatoire' },
                { id: 'loop', label: 'Boucle' },
                { id: 'off', label: 'Coupé' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMusicMode(m.id);
                  }}
                  className={`rounded-xl border py-2 text-[11px] font-bold transition-colors ${
                    musicMode === m.id
                      ? m.id === 'off'
                        ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                        : m.id === 'loop'
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                      : 'border-[#1F2A3C] bg-[#090D14] text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Volume musique</span>
                <span className="tabular-nums font-bold text-emerald-300">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                className="w-full accent-emerald-400"
              />
            </div>

            <ToggleRow
              label="Changer de titre à chaque exercice (crossfade 800 ms)"
              checked={switchOnExerciseChange}
              onToggle={() => setSwitchOnExerciseChange(!switchOnExerciseChange)}
            />

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                openMusicLibrary();
              }}
              className="btn-emerald-glow w-full rounded-xl py-2.5 text-xs font-extrabold active:scale-[0.98]"
            >
              Ouvrir la bibliothèque MP3 ({musicTracks.length})
            </button>
          </section>

          {/* Local Notifications */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Bell className="h-4 w-4 text-cyan-400" />
              Notifications locales
            </h2>
            <ToggleRow
              label="Rappels post-prières (+15 min)"
              checked={state.prayerSettings.prayerNotifEnabled}
              onToggle={() =>
                updatePrayerSettings({ prayerNotifEnabled: !state.prayerSettings.prayerNotifEnabled })
              }
            />
            <ToggleRow
              label={`Rappel séance du soir (${state.profile.eveningTime})`}
              checked={state.prayerSettings.eveningNotifEnabled}
              onToggle={() =>
                updatePrayerSettings({ eveningNotifEnabled: !state.prayerSettings.eveningNotifEnabled })
              }
            />
            <ToggleRow
              label="Rappel pesée hebdomadaire à jeun"
              checked={state.prayerSettings.weighInNotifEnabled}
              onToggle={() =>
                updatePrayerSettings({ weighInNotifEnabled: !state.prayerSettings.weighInNotifEnabled })
              }
            />
            <button
              type="button"
              onClick={handleSaveNotifs}
              className="w-full rounded-xl bg-cyan-500/20 border border-cyan-500/40 py-2.5 text-xs font-bold text-cyan-200 active:scale-[0.98]"
            >
              Synchroniser les rappels Android
            </button>
          </section>

          {/* Backup & Danger zone */}
          <section className="rounded-3xl border border-[#1F2A3C] bg-[#131A26] p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-100">Sauvegarde &amp; Données</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1F2A3C] bg-[#090D14] py-3 text-xs font-semibold text-emerald-300"
              >
                <Download className="h-4 w-4" />
                Exporter JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#1F2A3C] bg-[#090D14] py-3 text-xs font-semibold text-cyan-300"
              >
                <Upload className="h-4 w-4" />
                Importer JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={onOpenOnboarding}
              className="w-full rounded-xl border border-[#1F2A3C] bg-[#090D14] py-2.5 text-xs font-medium text-slate-300"
            >
              Revoir l’écran de bienvenue
            </button>

            <button
              type="button"
              onClick={handleReset}
              className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition-colors ${
                confirmResetStep === 1
                  ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                  : 'border-rose-500/30 bg-rose-500/5 text-rose-400'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmResetStep === 1
                ? 'Confirmer la réinitialisation complète ?'
                : 'Réinitialiser toutes les données'}
            </button>
          </section>
        </div>
      )}

      {/* Saved Cardio Route Replay Modal (portaled above BottomNav) */}
      {selectedWorkout &&
        selectedWorkout.route &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 sm:items-center sm:p-4 backdrop-blur-sm"
            onClick={() => setSelectedWorkout(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="card-oled max-h-[90dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain touch-pan-y rounded-t-3xl sm:rounded-3xl p-4 pb-[max(24px,env(safe-area-inset-bottom))] space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Tracé GPS · {selectedWorkout.date}
                  </div>
                  <h3 className="text-base font-extrabold text-white">{selectedWorkout.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWorkout(null)}
                  aria-label="Fermer le tracé"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#243247] bg-[#0A0F15] text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <RouteMap
                route={selectedWorkout.route}
                fallbackCenter={{
                  lat: state.prayerSettings.latitude,
                  lng: state.prayerSettings.longitude,
                }}
                live={false}
                heightClass="h-56"
              />

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-2.5 text-center">
                  <div className="tabular-nums text-base font-extrabold text-emerald-400">
                    {formatDistance(selectedWorkout.distanceMeters ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-400">Distance</div>
                </div>
                <div className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-2.5 text-center">
                  <div className="tabular-nums text-base font-extrabold text-white">
                    {formatClock(selectedWorkout.durationSec)}
                  </div>
                  <div className="text-[10px] text-slate-400">Durée</div>
                </div>
                <div className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-2.5 text-center">
                  <div className="tabular-nums text-base font-extrabold text-cyan-300">
                    {formatPace(selectedWorkout.avgPaceSecPerKm)}
                  </div>
                  <div className="text-[10px] text-slate-400">min/km</div>
                </div>
              </div>

              {selectedWorkout.notes && (
                <p className="rounded-xl border border-[#1F2A3C] bg-[#090D14] p-3 text-xs text-slate-300">
                  {selectedWorkout.notes}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function SettingNumber({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-medium text-slate-300">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - step))}
          className="h-8 w-8 rounded-lg border border-[#1F2A3C] bg-[#090D14] text-sm font-bold text-slate-300"
        >
          -
        </button>
        <span className="tabular-nums w-16 text-center text-xs font-bold text-emerald-300">
          {value} {unit}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + step))}
          className="h-8 w-8 rounded-lg border border-[#1F2A3C] bg-[#090D14] text-sm font-bold text-slate-300"
        >
          +
        </button>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        triggerHaptic('light');
        onToggle();
      }}
      className="flex w-full items-center justify-between gap-3 py-1 text-left"
    >
      <span className="text-xs text-slate-300">{label}</span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-emerald-500' : 'bg-[#1F2A3C]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}
