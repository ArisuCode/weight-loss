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
 * Illustrated athletic male character SVGs modeled directly after the user's
 * preferred `superman_pull.png` character style:
 *   - Styled short dark hair (#394456)
 *   - Muscular shaded metallic-slate anatomy (#5C6B7F / #465366 / #2E3847)
 *   - Athletic dark charcoal shorts (#2B3342)
 *   - Striated glowing emerald muscles (#19B681 / #5EEAD4 / #0D5942)
 */
function AthleticCharacterSvg({ visualKey }: { visualKey: ExerciseVisualKey }) {
  const bg = '#0A0F15';
  const skinLight = '#637388';
  const skinMid = '#4A586C';
  const skinShadow = '#323D4D';
  const hair = '#394456';
  const shorts = '#2B3442';
  const outline = '#18202C';
  const emerald = '#19B681';
  const emeraldHi = '#5EEAD4';
  const emeraldFiber = '#0D5942';

  if (visualKey === 'quad_stretch') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Étirement quadriceps">
        <rect width="256" height="256" fill={bg} />

        {/* Back supporting leg (muscular slate standing leg + foot) */}
        <path
          d="M111 130 L106 174 L103 212 L90 225 C86 229 88 234 94 234 L118 234 C122 234 123 230 122 224 L123 176 L128 130 Z"
          fill={skinShadow}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Back arm extended forward slightly for balance */}
        <path
          d="M111 76 L92 96 L79 112 C76 116 80 120 85 117 L100 104 L116 88 Z"
          fill={skinShadow}
          stroke={outline}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Head with realistic nose/chin/ear + styled short hair */}
        <path
          d="M112 60 C108 58 104 56 103 52 L101 47 C99 45 100 42 103 40 C104 33 109 27 118 27 C127 27 132 34 132 43 C132 50 128 55 125 59 L125 66 L112 66 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Styled dark short hair cap */}
        <path
          d="M104 39 C104 28 113 22 123 24 C132 26 136 35 133 45 C131 48 128 48 126 44 C124 41 121 41 119 44 C116 40 111 38 104 39 Z"
          fill={hair}
          stroke={outline}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Athletic Torso (chest, ribs, abs shading) */}
        <path
          d="M109 65 C104 70 102 79 104 90 C106 99 108 108 107 116 L136 116 C136 105 135 95 137 84 C138 74 133 66 125 65 Z"
          fill={skinMid}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M106 89 C112 92 119 92 124 89" fill="none" stroke={skinShadow} strokeWidth="1.8" />
        <path d="M111 98 L122 98 M112 105 L122 105" stroke={skinShadow} strokeWidth="1.5" strokeLinecap="round" />

        {/* Athletic Charcoal Shorts */}
        <path
          d="M106 114 L137 114 C140 124 140 135 136 146 L110 146 C106 136 105 125 106 114 Z"
          fill={shorts}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Stretched Front Leg (thigh emerging from shorts, bent knee, calf, foot clasped behind) */}
        <path
          d="M113 142 C111 158 114 170 121 178 C126 184 133 183 139 175 L160 144 L173 128 L180 135 C184 138 187 134 183 128 L172 115 C168 111 163 113 160 120 L144 143 L131 159 L134 142 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Striated Emerald Quadriceps Highlight */}
        <path
          d="M114 134 C112 149 114 163 120 173 C124 178 129 176 130 169 C131 157 132 145 131 134 Z"
          fill={emerald}
          stroke={emeraldFiber}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M118 136 C116 149 117 161 121 171 M123 136 C122 149 123 161 125 171"
          fill="none"
          stroke={emeraldFiber}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M116 140 C115 150 116 159 119 167"
          fill="none"
          stroke={emeraldHi}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Foreground Muscular Arm reaching back to hold foot */}
        <path
          d="M122 70 C131 70 138 77 139 87 L144 108 L161 123 C165 127 162 133 156 130 L135 114 C131 111 129 107 128 102 L123 86 C120 79 118 72 122 70 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M122 83 C127 86 133 85 137 82" fill="none" stroke={skinShadow} strokeWidth="1.6" />
      </svg>
    );
  }

  if (visualKey === 'reverse_lunge') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Fentes arrière légères">
        <rect width="256" height="256" fill={bg} />

        {/* Rear stepping leg */}
        <path
          d="M124 134 L140 168 C143 175 148 180 156 183 L189 194 L196 207 C198 210 204 208 203 202 L198 186 L158 167 L144 132 Z"
          fill={skinShadow}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Head + Styled short dark hair */}
        <path
          d="M107 58 C103 56 99 54 98 50 L96 45 C94 43 95 40 98 38 C99 31 104 25 113 25 C122 25 127 32 127 41 C127 48 123 53 120 57 L120 65 L106 65 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M99 38 C99 27 108 21 118 23 C127 25 131 33 128 44 C126 46 123 46 121 43 C119 39 115 39 113 42 C110 38 105 37 99 38 Z"
          fill={hair}
          stroke={outline}
          strokeWidth="1.6"
        />

        {/* Muscular Torso */}
        <path
          d="M104 65 C98 70 97 79 99 90 C100 100 103 108 103 116 L134 116 C133 105 132 95 133 83 C133 73 128 65 120 64 Z"
          fill={skinMid}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M102 88 C108 91 115 91 120 88" fill="none" stroke={skinShadow} strokeWidth="1.7" />

        {/* Athletic Shorts */}
        <path
          d="M102 114 L135 114 C141 124 141 138 134 146 L104 146 C99 136 100 124 102 114 Z"
          fill={shorts}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Front Leg at 90 degrees */}
        <path
          d="M106 130 L67 139 C59 142 55 148 55 156 L56 203 L42 208 C37 210 37 216 43 217 L71 217 C76 217 78 213 77 207 L75 198 L77 161 L119 150 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Striated Emerald Front Quadriceps & Glute */}
        <path
          d="M108 131 L69 141 C64 143 64 151 70 153 L112 145 C116 144 115 131 108 131 Z"
          fill={emerald}
          stroke={emeraldFiber}
          strokeWidth="1.4"
        />
        <path d="M106 136 L72 145 M108 141 L74 149" stroke={emeraldFiber} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M104 134 L73 142" stroke={emeraldHi} strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />

        <path
          d="M123 122 C134 122 139 132 134 141 C128 146 119 144 116 137 C114 130 117 122 123 122 Z"
          fill={emerald}
          stroke={emeraldFiber}
          strokeWidth="1.3"
        />
        <path d="M127 126 C132 129 133 135 130 139" fill="none" stroke={emeraldHi} strokeWidth="1.3" strokeLinecap="round" />

        {/* Foreground Muscular Arm on hip */}
        <path
          d="M117 72 C125 72 131 78 132 88 L134 104 L121 117 C117 120 112 117 115 111 L122 100 L119 85 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (visualKey === 'cat_cow') {
    return (
      <svg viewBox="0 0 256 256" className="h-full w-full select-none" role="img" aria-label="Dos rond dos creux">
        <rect width="256" height="256" fill={bg} />

        {/* Far arm & knee */}
        <path d="M170 120 L166 184 L179 186 L181 180 L175 178 L180 122 Z" fill={skinShadow} stroke={outline} strokeWidth="1.8" />
        <path d="M78 132 L78 184 L48 186 L48 179 L68 176 L67 132 Z" fill={skinShadow} stroke={outline} strokeWidth="1.8" />

        {/* Near kneeling leg */}
        <path
          d="M66 132 L84 134 L82 185 C82 190 78 193 72 193 L40 193 C34 193 33 187 38 185 L62 181 L62 146 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Athletic Torso */}
        <path
          d="M67 122 C84 94 128 86 168 106 C176 110 180 118 176 128 C172 135 164 136 155 133 C130 123 102 124 83 140 C74 144 63 136 67 122 Z"
          fill={skinMid}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Charcoal shorts on hips */}
        <path
          d="M66 120 C75 113 88 113 96 120 L92 142 C82 145 71 144 64 136 Z"
          fill={shorts}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Striated Emerald Back / Spine Mobilization */}
        <path
          d="M84 114 C102 96 134 93 162 108 C166 110 165 118 159 118 C133 107 104 109 89 122 C84 124 80 119 84 114 Z"
          fill={emerald}
          stroke={emeraldFiber}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M89 115 C107 101 133 99 158 112" fill="none" stroke={emeraldHi} strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
        <path d="M93 118 C110 105 132 104 155 115" fill="none" stroke={emeraldFiber} strokeWidth="1.1" strokeLinecap="round" />

        {/* Head with styled dark short hair */}
        <path
          d="M174 114 L184 116 C194 114 205 119 208 128 C210 137 204 146 195 147 C189 148 184 144 181 139 L172 132 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M183 116 C194 110 208 116 210 128 C211 132 208 134 204 131 C198 126 191 124 184 123 Z"
          fill={hair}
          stroke={outline}
          strokeWidth="1.5"
        />

        {/* Supporting muscular arm */}
        <path
          d="M158 113 C165 111 172 115 173 123 L176 184 L189 187 C193 188 192 193 186 193 L167 193 C163 193 161 189 161 184 L158 130 C155 122 154 115 158 113 Z"
          fill={skinLight}
          stroke={outline}
          strokeWidth="2"
          strokeLinejoin="round"
        />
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
          <AthleticCharacterSvg visualKey={visualKey} />
        )}
      </div>
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-emerald-400/15" />
    </div>
  );
}
