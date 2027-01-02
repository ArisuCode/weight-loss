import { useState } from 'react';
import { Activity } from 'lucide-react';
import type { ExerciseVisualKey } from '../data/workouts';

interface ExerciseVisualProps {
  visualKey: ExerciseVisualKey;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  mirror?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-12 w-12 rounded-xl',
  sm: 'h-[72px] w-[72px] rounded-2xl',
  md: 'h-44 w-44 rounded-3xl',
  lg: 'h-56 w-56 rounded-3xl',
};

/**
 * Clean unified exercise thumbnail using the peak contraction pose (`<id>_peak.png`)
 * so every card thumbnail matches the exact character shown in `<ExerciseMotionDemo />`.
 */
export function ExerciseVisual({
  visualKey,
  alt,
  size = 'lg',
  mirror = false,
  className = '',
}: ExerciseVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden border border-[#243247] bg-[#090D14] shadow-[0_8px_22px_-10px_rgba(16,185,129,0.22)] ${SIZE_MAP[size]} ${className}`}
    >
      <div className={`h-full w-full ${mirror ? '-scale-x-100' : ''}`}>
        {!imgFailed ? (
          <img
            src={`/assets/exercises/${visualKey}_peak.png`}
            alt={alt}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain"
            loading="eager"
            draggable={false}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#090D14] text-emerald-400">
            <Activity className="h-7 w-7 opacity-80" />
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-emerald-400/15" />
    </div>
  );
}
