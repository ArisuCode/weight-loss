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
  mirror?: boolean;
  className?: string;
}

/**
 * Sculpted anatomical vector silhouettes matching the exact palette, proportions,
 * contour strokes, and segmented emerald muscle styling of the PNG exercise set.
 * Palette sampled directly from the PNG set:
 *   bg: #0A0F15 | body: #313E4F | depth limb: #253040 | stroke: #65768C
 *   muscle: #19B681 | highlight: #2DD49A | muscle divider: #0E4D3A
 */
function SculptedAnatomicalSvg({ visualKey }: { visualKey: ExerciseVisualKey }) {
  const bg = '#0A0F15';
  const body = '#313E4F';
  const depth = '#242F3E';
  const stroke = '#687990';
  const innerLine = '#1D2735';
  const emerald = '#19B681';
  const emeraldHi = '#32D89E';
  const emeraldDark = '#0D523D';

  if (visualKey === 'quad_stretch') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Étirement quadriceps">
        <rect width="256" height="256" fill={bg} />

        {/* Back supporting leg (depth layer, standing straight) */}
        <path
          d="M111 124 L106 168 L103 206 C103 212 103 218 102 222 L92 225 C86 226 83 229 84 233 L115 233 C119 233 121 230 121 225 L121 214 L123 172 L127 126 Z"
          fill={depth}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Back arm extended forward slightly for balance */}
        <path
          d="M110 74 L92 94 L78 108 C75 111 77 116 82 114 L98 102 L114 86 Z"
          fill={depth}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Sculpted Head & Neck (facing left, exact athletic profile) */}
        <path
          d="M113 59 C110 56 105 56 103 52 C102 50 103 48 102 46 C100 44 100 42 102 40 C102 33 107 25 116 25 C126 25 132 32 132 42 C132 49 128 54 125 58 L125 65 L112 65 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Athletic Torso (chest, abs, lower back, glute contour) */}
        <path
          d="M110 64 C105 68 102 76 103 87 C104 97 107 106 107 118 C107 124 109 130 115 132 L132 131 C138 128 140 120 137 112 C135 104 134 95 136 84 C137 74 133 66 125 64 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Shorts & chest contour lines */}
        <path d="M107 113 L136 112" stroke={innerLine} strokeWidth="1.6" />
        <path d="M105 88 C111 90 117 90 121 88" fill="none" stroke={innerLine} strokeWidth="1.4" />

        {/* Stretched Front/Outer Leg (knee bent, heel pulled to glute) */}
        <path
          d="M113 125 C110 144 112 162 118 175 C122 183 130 183 136 176 L158 145 C163 138 167 132 172 128 L178 134 C182 137 185 133 182 128 L172 115 C168 111 163 113 160 119 L144 142 L130 158 C130 146 132 136 134 126 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Targeted Quadriceps Muscle Group (rectus femoris + vastus lateralis) */}
        <path
          d="M115 129 C112 144 114 159 119 170 C122 175 127 174 128 168 C129 156 130 142 130 130 C126 127 119 127 115 129 Z"
          fill={emerald}
          stroke={emeraldDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Muscle fiber separation + bright highlight */}
        <path
          d="M121 131 C119 144 120 157 123 169"
          fill="none"
          stroke={emeraldDark}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M117 135 C116 146 117 156 120 165"
          fill="none"
          stroke={emeraldHi}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Foreground Arm reaching back to clasp foot/ankle */}
        <path
          d="M123 70 C131 70 137 76 138 85 L143 107 L160 123 C164 127 161 133 155 130 L135 114 C132 111 130 108 129 103 L124 85 C121 79 119 72 123 70 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Deltoid & shorts hem details */}
        <path d="M120 82 C125 85 131 84 136 81" fill="none" stroke={innerLine} strokeWidth="1.4" />
      </svg>
    );
  }

  if (visualKey === 'reverse_lunge') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Fentes arrière légères">
        <rect width="256" height="256" fill={bg} />

        {/* Rear stepping leg (depth layer, knee hovering above floor) */}
        <path
          d="M123 128 L139 166 C142 174 147 179 155 182 L189 194 L196 206 C198 209 203 207 203 202 L198 186 C196 181 192 179 187 177 L157 166 L142 126 Z"
          fill={depth}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Sculpted Head & Neck (facing left) */}
        <path
          d="M107 58 C104 56 99 55 97 51 C96 49 97 47 96 45 C94 43 94 41 96 39 C97 31 102 24 111 24 C121 24 127 31 127 41 C127 48 123 53 120 57 L120 65 L106 65 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Upright Athletic Torso */}
        <path
          d="M104 65 C98 70 97 79 98 90 C99 101 102 110 103 122 C104 130 110 135 119 135 L134 133 C140 129 141 120 137 111 C134 103 132 94 133 83 C133 73 128 65 120 64 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M103 115 L136 114" stroke={innerLine} strokeWidth="1.6" />

        {/* Front Leg bent at 90 degrees */}
        <path
          d="M111 124 L68 136 C59 139 55 145 55 154 L56 202 L43 207 C38 209 37 215 43 216 L71 216 C76 216 78 212 77 207 L75 198 L77 159 L126 146 C135 143 139 134 136 125 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Highlighted Front Quadriceps */}
        <path
          d="M111 128 L70 139 C65 141 64 148 70 150 L114 141 C118 140 118 128 111 128 Z"
          fill={emerald}
          stroke={emeraldDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M108 133 L73 142"
          fill="none"
          stroke={emeraldHi}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M110 138 L76 146"
          fill="none"
          stroke={emeraldDark}
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Highlighted Glute */}
        <path
          d="M123 121 C134 121 139 131 134 140 C129 145 119 144 116 136 C114 129 117 121 123 121 Z"
          fill={emerald}
          stroke={emeraldDark}
          strokeWidth="1.2"
        />
        <path
          d="M127 125 C132 128 133 134 130 138"
          fill="none"
          stroke={emeraldHi}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* Foreground Arm bent on hip */}
        <path
          d="M117 72 C125 72 130 78 131 87 L133 103 L121 117 C117 120 112 117 115 111 L122 100 L119 85 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (visualKey === 'cat_cow') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Dos rond dos creux">
        <rect width="256" height="256" fill={bg} />

        {/* Far arm & knee (depth layer) */}
        <path
          d="M170 120 L166 184 L179 186 L181 180 L175 178 L180 122 Z"
          fill={depth}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M78 132 L78 184 L48 186 L48 179 L68 176 L67 132 Z"
          fill={depth}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Near Leg kneeling (thigh, knee, shin, foot) */}
        <path
          d="M66 122 C60 130 59 144 62 162 L65 186 C66 191 71 193 77 192 L41 192 C35 192 33 186 38 184 L60 180 L58 145 L72 126 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M66 122 L84 128 L82 184 C82 189 78 192 72 192 L65 192 L64 146 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Arched Athletic Torso (Cat pose spinal mobilization) */}
        <path
          d="M67 122 C84 94 128 86 168 106 C176 110 180 118 176 128 C172 135 164 136 155 133 C130 123 102 124 83 140 C74 144 63 136 67 122 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Highlighted Spinal Erectors & Lats along upper/mid/lower back */}
        <path
          d="M78 117 C97 97 132 93 162 108 C166 110 165 117 159 117 C132 106 102 108 86 124 C80 127 74 122 78 117 Z"
          fill={emerald}
          stroke={emeraldDark}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M84 116 C103 101 131 99 157 111"
          fill="none"
          stroke={emeraldHi}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Subtle abdominal core activation */}
        <path
          d="M104 125 C119 121 135 122 149 127"
          fill="none"
          stroke={emerald}
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Sculpted Head & Neck tilted slightly down (neutral cat stretch) */}
        <path
          d="M174 114 L184 116 C194 114 205 119 208 128 C210 137 204 146 195 147 C189 148 184 144 181 139 L172 132 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Near Supporting Arm planted vertically under shoulder */}
        <path
          d="M158 113 C165 111 172 115 173 123 L176 184 L189 187 C193 188 192 193 186 193 L167 193 C163 193 161 189 161 184 L158 130 C155 122 154 115 158 113 Z"
          fill={body}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M84 128 L76 140" stroke={innerLine} strokeWidth="1.4" />
      </svg>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#0A0F15] text-emerald-400">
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

export function ExerciseVisual({ visualKey, alt, size = 'lg', mirror = false, className = '' }: ExerciseVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const usePng = PNG_AVAILABLE.has(visualKey) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden border border-[#243247] bg-[#0A0F15] shadow-[0_8px_22px_-10px_rgba(16,185,129,0.22)] ${SIZE_MAP[size]} ${className}`}
    >
      <div className={`h-full w-full ${mirror ? '-scale-x-100' : ''}`}>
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
          <SculptedAnatomicalSvg visualKey={visualKey} />
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-emerald-400/15" />
    </div>
  );
}
