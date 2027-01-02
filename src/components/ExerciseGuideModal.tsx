import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ExternalLink, Wind, X } from 'lucide-react';
import type { ExerciseVisualKey, TempoConfig } from '../data/workouts';
import { EXERCISE_GUIDES } from '../data/exerciseGuides';
import { ExerciseMotionDemo } from './ExerciseMotionDemo';

interface ExerciseGuideModalProps {
  visualKey: ExerciseVisualKey;
  tempo?: TempoConfig;
  mirror?: boolean;
  onClose: () => void;
}

export function ExerciseGuideModal({
  visualKey,
  tempo,
  mirror = false,
  onClose,
}: ExerciseGuideModalProps) {
  const guide = EXERCISE_GUIDES[visualKey];

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(guide.youtubeQuery)}`;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Guide d'exécution : ${guide.title}`}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-oled flex max-h-[90dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#1F2A3C] px-4 py-3.5">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              Guide d’exécution · {guide.viewHint}
            </span>
            <h2 className="text-base font-extrabold leading-snug text-white">{guide.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#243247] bg-[#0A0F15] text-slate-300 active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body (renders cleanly above BottomNav via Portal) */}
        <div
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain touch-pan-y p-4 pb-[max(28px,env(safe-area-inset-bottom))]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Unified 2-Pose / Breathing Motion Demo */}
          <ExerciseMotionDemo exerciseId={visualKey} tempo={tempo} mirror={mirror} />

          {/* Targeted muscles chips */}
          <div className="flex flex-wrap gap-1.5">
            {guide.muscles.map((m) => (
              <span
                key={m}
                className="rounded-full border border-emerald-400/25 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300"
              >
                {m}
              </span>
            ))}
          </div>

          {/* Start Position */}
          <div className="rounded-2xl border border-[#1F2A3C] bg-[#0A0F15]/85 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              Position de départ
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">{guide.startPosition}</p>
          </div>

          {/* 3-Step Execution */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Exécution pas à pas
            </div>
            {guide.steps.map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-[#1F2A3C] bg-[#0D1420] p-2.5 text-xs text-slate-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-extrabold text-emerald-300">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </div>
            ))}
          </div>

          {/* Breathing */}
          <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3 text-xs text-cyan-100">
            <Wind className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div>
              <span className="font-bold text-cyan-200">Respiration : </span>
              {guide.breathing}
            </div>
          </div>

          {/* Common Mistake */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <span className="font-bold text-amber-300">Erreur à éviter : </span>
              {guide.commonMistake}
            </div>
          </div>

          {/* Optional YouTube Demo Link */}
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#26344A] bg-[#0B111C] py-3 text-xs font-bold text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-emerald-300"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Voir une démo vidéo sur YouTube (optionnel · internet)
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
