import { useState } from 'react';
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
]);

interface ExerciseVisualProps {
  visualKey: ExerciseVisualKey;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Animated anatomical SVG visual used for warm-up / stretch exercises
 * and as an automatic fallback if a raster PNG illustration fails to load.
 */
function AnimatedExerciseSvg({ visualKey }: { visualKey: ExerciseVisualKey }) {
  const baseBody = '#334155';
  const stroke = '#64748B';
  const emerald = '#10B981';

  return (
    <svg
      viewBox="0 0 240 200"
      className="h-full w-full select-none"
      role="img"
      aria-label={visualKey}
    >
      <defs>
        <radialGradient id="exGlow" cx="50%" cy="52%" r="46%">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#090D14" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="240" height="200" fill="#090D14" />
      <circle cx="120" cy="105" r="88" fill="url(#exGlow)" />
      {/* Subtle floor line */}
      <line x1="28" y1="168" x2="212" y2="168" stroke="#1F2A3C" strokeWidth="2" strokeLinecap="round" />

      {visualKey === 'joint_rotations' && (
        <g>
          {/* Standing silhouette with rotating shoulder & hip rings */}
          <circle cx="120" cy="48" r="14" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <rect x="103" y="65" width="34" height="52" rx="14" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <rect x="104" y="117" width="13" height="48" rx="6" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <rect x="123" y="117" width="13" height="48" rx="6" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <g style={{ transformOrigin: '94px 76px' }} className="anim-swing-arm">
            <rect x="82" y="70" width="14" height="42" rx="7" fill={baseBody} stroke={stroke} strokeWidth="2" />
          </g>
          <g style={{ transformOrigin: '146px 76px' }} className="anim-swing-arm">
            <rect x="144" y="70" width="14" height="42" rx="7" fill={baseBody} stroke={stroke} strokeWidth="2" />
          </g>
          {/* Glowing rotation halos */}
          <g style={{ transformOrigin: '103px 76px' }} className="anim-rotate">
            <circle cx="103" cy="76" r="13" fill="none" stroke={emerald} strokeWidth="2.5" strokeDasharray="18 12" />
          </g>
          <g style={{ transformOrigin: '137px 76px' }} className="anim-rotate">
            <circle cx="137" cy="76" r="13" fill="none" stroke={emerald} strokeWidth="2.5" strokeDasharray="18 12" />
          </g>
          <ellipse cx="120" cy="116" rx="22" ry="8" fill="none" stroke={emerald} strokeWidth="2.5" strokeDasharray="24 10" className="anim-muscle" />
          <circle cx="110" cy="162" r="5" fill={emerald} className="anim-muscle" />
          <circle cx="130" cy="162" r="5" fill={emerald} className="anim-muscle" />
        </g>
      )}

      {visualKey === 'reverse_lunge' && (
        <g className="anim-bob">
          {/* Head */}
          <circle cx="112" cy="48" r="13" fill={baseBody} stroke={stroke} strokeWidth="2" />
          {/* Torso */}
          <path d="M104 64 L124 64 L128 112 L106 112 Z" fill={baseBody} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          {/* Front leg (left/emerald quad+glute) */}
          <path d="M110 110 L76 122 L76 164" fill="none" stroke={baseBody} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M110 110 L76 122" fill="none" stroke={emerald} strokeWidth="11" strokeLinecap="round" className="anim-muscle" />
          {/* Rear leg stepping back */}
          <path d="M122 110 L146 144 L178 158" fill="none" stroke={baseBody} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
          {/* Arm balance */}
          <path d="M114 74 L92 94" fill="none" stroke={stroke} strokeWidth="8" strokeLinecap="round" />
          {/* Glute highlight */}
          <circle cx="120" cy="108" r="9" fill={emerald} className="anim-muscle" />
        </g>
      )}

      {visualKey === 'cat_cow' && (
        <g>
          {/* Knees & arms anchored on floor */}
          <path d="M76 118 L76 164" fill="none" stroke={baseBody} strokeWidth="11" strokeLinecap="round" />
          <path d="M158 118 L158 164" fill="none" stroke={baseBody} strokeWidth="11" strokeLinecap="round" />
          <path d="M158 164 L174 164" fill="none" stroke={baseBody} strokeWidth="8" strokeLinecap="round" />
          {/* Lower leg back */}
          <path d="M76 164 L48 164" fill="none" stroke={baseBody} strokeWidth="9" strokeLinecap="round" />
          {/* Flexing spine */}
          <g className="anim-catcow" style={{ transformOrigin: '117px 118px' }}>
            <path d="M76 118 Q117 94 158 118" fill="none" stroke={emerald} strokeWidth="16" strokeLinecap="round" className="anim-muscle" />
            <circle cx="176" cy="104" r="12" fill={baseBody} stroke={stroke} strokeWidth="2" />
          </g>
        </g>
      )}

      {visualKey === 'quad_stretch' && (
        <g className="anim-breathe" style={{ transformOrigin: '120px 110px' }}>
          {/* Standing head & torso */}
          <circle cx="122" cy="40" r="13" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <rect x="109" y="56" width="26" height="54" rx="12" fill={baseBody} stroke={stroke} strokeWidth="2" />
          {/* Supporting leg */}
          <path d="M116 108 L116 165" fill="none" stroke={baseBody} strokeWidth="13" strokeLinecap="round" />
          {/* Bent leg held by hand */}
          <path d="M126 108 L128 142 L156 122" fill="none" stroke={baseBody} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M126 110 L128 140" fill="none" stroke={emerald} strokeWidth="9" strokeLinecap="round" className="anim-muscle" />
          {/* Hand pulling ankle */}
          <path d="M128 68 L156 118" fill="none" stroke={stroke} strokeWidth="7" strokeLinecap="round" />
        </g>
      )}

      {(visualKey === 'pushup' || visualKey === 'plank') && (
        <g className={visualKey === 'pushup' ? 'anim-pushup' : 'anim-breathe'} style={{ transformOrigin: '120px 135px' }}>
          <line x1="60" y1="126" x2="176" y2="146" stroke={baseBody} strokeWidth="18" strokeLinecap="round" />
          <line x1="92" y1="131" x2="138" y2="140" stroke={emerald} strokeWidth="11" strokeLinecap="round" className="anim-muscle" />
          <circle cx="186" cy="134" r="11" fill={baseBody} stroke={stroke} strokeWidth="2" />
          {visualKey === 'pushup' ? (
            <path d="M168 142 L170 166" fill="none" stroke={emerald} strokeWidth="9" strokeLinecap="round" className="anim-muscle" />
          ) : (
            <path d="M162 142 L156 164 L176 164" fill="none" stroke={baseBody} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          )}
          <path d="M60 126 L56 162" fill="none" stroke={baseBody} strokeWidth="8" strokeLinecap="round" />
        </g>
      )}

      {(visualKey === 'squat' || visualKey === 'bulgarian_squat') && (
        <g className="anim-bob">
          {visualKey === 'bulgarian_squat' && (
            <rect x="150" y="132" width="44" height="36" rx="4" fill="#182233" stroke="#334155" strokeWidth="2" />
          )}
          <circle cx="106" cy="54" r="13" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <path d="M108 69 L92 114" fill="none" stroke={baseBody} strokeWidth="20" strokeLinecap="round" />
          <path d="M92 114 L124 128 L118 164" fill="none" stroke={emerald} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" className="anim-muscle" />
          {visualKey === 'bulgarian_squat' && (
            <path d="M92 114 L132 132 L162 130" fill="none" stroke={baseBody} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          )}
          <path d="M108 78 L142 86" fill="none" stroke={stroke} strokeWidth="8" strokeLinecap="round" />
        </g>
      )}

      {(visualKey === 'glute_bridge' || visualKey === 'dead_bug') && (
        <g className={visualKey === 'glute_bridge' ? 'anim-bridge' : 'anim-breathe'} style={{ transformOrigin: '120px 140px' }}>
          <circle cx="62" cy="152" r="11" fill={baseBody} stroke={stroke} strokeWidth="2" />
          {visualKey === 'glute_bridge' ? (
            <>
              <path d="M74 156 L124 122 L156 128 L166 164" fill="none" stroke={baseBody} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="126" cy="123" r="11" fill={emerald} className="anim-muscle" />
            </>
          ) : (
            <>
              <line x1="74" y1="156" x2="146" y2="156" stroke={baseBody} strokeWidth="16" strokeLinecap="round" />
              <ellipse cx="114" cy="152" rx="18" ry="8" fill={emerald} className="anim-muscle" />
              <path d="M84 152 L54 128" fill="none" stroke={stroke} strokeWidth="8" strokeLinecap="round" className="anim-swing-arm" />
              <path d="M142 152 L176 126" fill="none" stroke={baseBody} strokeWidth="10" strokeLinecap="round" className="anim-swing-leg" />
              <path d="M142 152 L152 122 L172 122" fill="none" stroke={stroke} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}
        </g>
      )}

      {(visualKey === 'superman_pull' || visualKey === 'reverse_snow_angel') && (
        <g className="anim-breathe" style={{ transformOrigin: '120px 150px' }}>
          <path d="M58 152 Q120 144 176 138" fill="none" stroke={baseBody} strokeWidth="15" strokeLinecap="round" />
          <path d="M104 146 Q132 140 162 140" fill="none" stroke={emerald} strokeWidth="11" strokeLinecap="round" className="anim-muscle" />
          <circle cx="186" cy="134" r="10" fill={baseBody} stroke={stroke} strokeWidth="2" />
          <path d="M168 138 L142 120" fill="none" stroke={emerald} strokeWidth="8" strokeLinecap="round" className="anim-muscle anim-swing-arm" />
        </g>
      )}

      {visualKey === 'child_pose' && (
        <g className="anim-breathe" style={{ transformOrigin: '120px 150px' }}>
          <path d="M74 156 Q88 122 126 144 L178 158" fill="none" stroke={baseBody} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 138 Q106 126 132 144" fill="none" stroke={emerald} strokeWidth="10" strokeLinecap="round" className="anim-muscle" />
          <circle cx="136" cy="154" r="10" fill={baseBody} stroke={stroke} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

const SIZE_MAP = {
  sm: 'h-16 w-16 rounded-xl',
  md: 'h-40 w-40 rounded-2xl',
  lg: 'h-56 w-56 rounded-3xl',
};

export function ExerciseVisual({ visualKey, alt, size = 'lg', className = '' }: ExerciseVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const usePng = PNG_AVAILABLE.has(visualKey) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden border border-[#1F2A3C] bg-[#090D14] shadow-[0_0_32px_rgba(16,185,129,0.08)] ${SIZE_MAP[size]} ${className}`}
    >
      {usePng ? (
        <img
          src={`/assets/exercises/${visualKey}.png`}
          alt={alt}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
          loading="eager"
          draggable={false}
        />
      ) : (
        <AnimatedExerciseSvg visualKey={visualKey} />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-emerald-500/15" />
    </div>
  );
}
