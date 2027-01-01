import { useState } from 'react';
import { Activity } from 'lucide-react';
import type { ExerciseVisualKey } from '../data/workouts';

const PNG_AVAILABLE: ReadonlySet<ExerciseVisualKey> = new Set<ExerciseVisualKey>([
  'pushup',
  'squat',
  'bulgarian_squat',
  'glute_bridge',
  'superman_pull',
  'reverse_snow_angel',
  'dead_bug',
  'plank',
  'child_pose',
  'joint_rotations',
]);

interface ExerciseVisualProps {
  visualKey: ExerciseVisualKey;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Clean, anatomically proportioned vector silhouettes for the 3 warm-up/cooldown
 * stretches without PNGs — strictly matching the dark OLED charcoal + emerald
 * muscle highlight style with a calm, realistic emerald glow (no broken stick limbs).
 */
function MobilityAnatomicalSvg({ visualKey }: { visualKey: ExerciseVisualKey }) {
  const fill = '#2A3547';
  const stroke = '#64748B';
  const emerald = '#10B981';

  if (visualKey === 'reverse_lunge') {
    return (
      <svg viewBox="0 0 240 240" className="h-full w-full select-none" role="img" aria-label="Fentes arrière">
        <defs>
          <radialGradient id="rlGlow" cx="46%" cy="62%" r="42%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#090D14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="240" height="240" fill="#090D14" />
        <circle cx="112" cy="146" r="88" fill="url(#rlGlow)" />
        {/* Head */}
        <circle cx="116" cy="52" r="14" fill={fill} stroke={stroke} strokeWidth="1.8" />
        {/* Torso & waist */}
        <path
          d="M104 70 C102 86 104 106 105 124 L128 124 C130 105 130 85 126 70 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Arms balanced on hips */}
        <path
          d="M107 76 L96 100 L108 114"
          fill="none"
          stroke={fill}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M107 76 L96 100 L108 114"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Back leg stepped backward */}
        <path
          d="M124 123 L144 166 L184 182"
          fill="none"
          stroke={fill}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M124 123 L144 166 L184 182"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Front leg at 90 degrees */}
        <path
          d="M109 124 L70 135 L68 188 L54 190"
          fill="none"
          stroke={fill}
          strokeWidth="17"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M109 124 L70 135 L68 188 L54 190"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Targeted emerald quad & glute highlight */}
        <path
          d="M116 118 C126 118 128 131 116 135 C106 138 100 130 105 121 Z"
          fill={emerald}
          className="anim-muscle"
        />
        <path
          d="M104 125 L75 134 C72 135 72 141 78 141 L104 133 Z"
          fill={emerald}
          className="anim-muscle"
        />
      </svg>
    );
  }

  if (visualKey === 'cat_cow') {
    return (
      <svg viewBox="0 0 240 240" className="h-full w-full select-none" role="img" aria-label="Dos rond dos creux">
        <defs>
          <radialGradient id="ccGlow" cx="50%" cy="48%" r="44%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#090D14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="240" height="240" fill="#090D14" />
        <circle cx="120" cy="120" r="88" fill="url(#ccGlow)" />
        {/* Thighs & shins kneeling */}
        <path
          d="M72 130 L74 182 L44 184"
          fill="none"
          stroke={fill}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M72 130 L74 182 L44 184"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Supporting arms */}
        <path
          d="M164 124 L164 182 L176 184"
          fill="none"
          stroke={fill}
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M164 124 L164 182 L176 184"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Arched torso */}
        <path
          d="M68 128 Q116 86 168 122 L162 140 Q116 112 76 142 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Head neutral */}
        <circle cx="186" cy="128" r="13" fill={fill} stroke={stroke} strokeWidth="1.8" />
        {/* Highlighted spinal erectors */}
        <path
          d="M80 120 Q118 93 156 117"
          fill="none"
          stroke={emerald}
          strokeWidth="9"
          strokeLinecap="round"
          className="anim-muscle"
        />
      </svg>
    );
  }

  if (visualKey === 'quad_stretch') {
    return (
      <svg viewBox="0 0 240 240" className="h-full w-full select-none" role="img" aria-label="Étirement quadriceps">
        <defs>
          <radialGradient id="qsGlow" cx="54%" cy="62%" r="42%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#090D14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="240" height="240" fill="#090D14" />
        <circle cx="128" cy="145" r="84" fill="url(#qsGlow)" />
        {/* Head */}
        <circle cx="116" cy="44" r="14" fill={fill} stroke={stroke} strokeWidth="1.8" />
        {/* Upright torso */}
        <path
          d="M104 62 L128 62 L131 120 L105 120 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Standing leg */}
        <path
          d="M112 120 L110 194 L98 196"
          fill="none"
          stroke={fill}
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M112 120 L110 194 L98 196"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bent leg pulled behind */}
        <path
          d="M124 120 L127 162 L156 130"
          fill="none"
          stroke={fill}
          strokeWidth="15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M124 120 L127 162 L156 130"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Hand gripping ankle */}
        <path
          d="M126 74 L138 106 L154 128"
          fill="none"
          stroke={fill}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M126 74 L138 106 L154 128"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Emerald front quad stretch highlight */}
        <path
          d="M121 124 L123 156"
          fill="none"
          stroke={emerald}
          strokeWidth="9"
          strokeLinecap="round"
          className="anim-muscle"
        />
      </svg>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#090D14] text-emerald-400">
      <Activity className="h-8 w-8 opacity-80" />
    </div>
  );
}

const SIZE_MAP = {
  xs: 'h-12 w-12 rounded-xl',
  sm: 'h-[72px] w-[72px] rounded-2xl',
  md: 'h-44 w-44 rounded-3xl',
  lg: 'h-56 w-56 rounded-3xl',
};

export function ExerciseVisual({ visualKey, alt, size = 'lg', className = '' }: ExerciseVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const usePng = PNG_AVAILABLE.has(visualKey) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden border border-[#243247] bg-[#090D14] shadow-[0_10px_28px_-10px_rgba(16,185,129,0.28)] ${SIZE_MAP[size]} ${className}`}
    >
      {/* Ambient subtle emerald halo */}
      <div className="anim-aura pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(16,185,129,0.16),transparent_68%)]" />
      {usePng ? (
        <img
          src={`/assets/exercises/${visualKey}.png`}
          alt={alt}
          onError={() => setImgFailed(true)}
          className="relative h-full w-full object-cover"
          loading="eager"
          draggable={false}
        />
      ) : (
        <div className="relative h-full w-full">
          <MobilityAnatomicalSvg visualKey={visualKey} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-emerald-400/18" />
    </div>
  );
}
