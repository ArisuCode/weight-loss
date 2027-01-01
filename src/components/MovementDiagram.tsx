import { motion } from 'framer-motion';
import type { ExerciseVisualKey } from '../data/workouts';

interface MovementDiagramProps {
  visualKey: ExerciseVisualKey;
  phase: 0 | 1; // 0 = Départ, 1 = Arrivée / Contraction
}

const BG = '#0A0F15';
const BODY = '#313E4F';
const DEPTH = '#222D3C';
const STROKE = '#687990';
const EMERALD = '#19B681';
const CYAN = '#06B6D4';

/**
 * Clean 2-phase interactive movement trajectory diagrams.
 * Specifically uses TOP-DOWN views for Reverse Snow Angels & Superman W-Pulls
 * so arm trajectories are 100% unmistakable at a glance.
 */
export function MovementDiagram({ visualKey, phase }: MovementDiagramProps) {
  const isEnd = phase === 1;

  // 1. REVERSE SNOW ANGEL — Crystal-clear TOP-DOWN view (arms sweep overhead -> hips)
  if (visualKey === 'reverse_snow_angel') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire anges inversés">
        <rect width="280" height="200" fill={BG} />
        <text x="14" y="20" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="1">
          VUE DE DESSUS (À PLAT VENTRE)
        </text>

        {/* Semicircular dashed trajectory arcs */}
        <path
          d="M 96 42 A 64 64 0 0 0 92 146"
          fill="none"
          stroke={EMERALD}
          strokeWidth="2.2"
          strokeDasharray="5 5"
          opacity="0.75"
        />
        <path
          d="M 184 42 A 64 64 0 0 1 188 146"
          fill="none"
          stroke={EMERALD}
          strokeWidth="2.2"
          strokeDasharray="5 5"
          opacity="0.75"
        />
        {/* Arrow heads along sweep */}
        <polygon points="62,96 54,84 68,85" fill={CYAN} />
        <polygon points="218,96 226,84 212,85" fill={CYAN} />

        {/* Torso + legs (top-down silhouette) */}
        <ellipse cx="140" cy="48" rx="13" ry="15" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
        <path
          d="M114 68 C116 62 164 62 166 68 L161 132 L119 132 Z"
          fill={BODY}
          stroke={STROKE}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Legs */}
        <path d="M121 132 L118 188 L134 188 L137 132 Z" fill={DEPTH} stroke={STROKE} strokeWidth="1.4" />
        <path d="M143 132 L146 188 L162 188 L159 132 Z" fill={DEPTH} stroke={STROKE} strokeWidth="1.4" />

        {/* Scapula / upper back target zone glowing stronger in Phase 2 */}
        <motion.path
          d="M121 72 L136 80 L134 102 L119 95 Z M159 72 L144 80 L146 102 L161 95 Z"
          fill={EMERALD}
          animate={{ opacity: isEnd ? 1 : 0.45 }}
          transition={{ duration: 0.45 }}
        />

        {/* Ghost start arms (overhead) */}
        <line x1="116" y1="72" x2="96" y2="38" stroke="#334155" strokeWidth="9" strokeLinecap="round" opacity="0.3" />
        <line x1="164" y1="72" x2="184" y2="38" stroke="#334155" strokeWidth="9" strokeLinecap="round" opacity="0.3" />

        {/* Left Arm mathematically anchored at shoulder (116, 72) sweeping smoothly along the arc */}
        <motion.line
          x1="116"
          y1="72"
          stroke={BODY}
          strokeWidth="11"
          strokeLinecap="round"
          animate={{
            x2: isEnd ? [96, 68, 98] : [98, 68, 96],
            y2: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />
        <motion.line
          x1="116"
          y1="72"
          stroke={EMERALD}
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={{
            x2: isEnd ? [96, 68, 98] : [98, 68, 96],
            y2: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />
        <motion.circle
          r="5"
          fill={EMERALD}
          animate={{
            cx: isEnd ? [96, 68, 98] : [98, 68, 96],
            cy: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />

        {/* Right Arm mathematically anchored at shoulder (164, 72) sweeping symmetrically */}
        <motion.line
          x1="164"
          y1="72"
          stroke={BODY}
          strokeWidth="11"
          strokeLinecap="round"
          animate={{
            x2: isEnd ? [184, 212, 182] : [182, 212, 184],
            y2: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />
        <motion.line
          x1="164"
          y1="72"
          stroke={EMERALD}
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={{
            x2: isEnd ? [184, 212, 182] : [182, 212, 184],
            y2: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />
        <motion.circle
          r="5"
          fill={EMERALD}
          animate={{
            cx: isEnd ? [184, 212, 182] : [182, 212, 184],
            cy: isEnd ? [38, 86, 126] : [126, 86, 38],
          }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 2. SUPERMAN W-PULLS — Crystal-clear TOP-DOWN view (Y overhead -> W elbows pulled to ribs)
  if (visualKey === 'superman_pull') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire tirages Superman W-Pulls">
        <rect width="280" height="200" fill={BG} />
        <text x="14" y="20" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="1">
          VUE DE DESSUS (Y → W)
        </text>

        {/* Vertical pull guide arrows */}
        <path d="M84 52 L84 102" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="84,108 79,98 89,98" fill={CYAN} />
        <path d="M196 52 L196 102" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="196,108 191,98 201,98" fill={CYAN} />

        {/* Body */}
        <ellipse cx="140" cy="54" rx="13" ry="15" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
        <path d="M114 74 C116 68 164 68 166 74 L161 136 L119 136 Z" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
        <path d="M121 136 L118 188 L134 188 L137 136 Z" fill={DEPTH} stroke={STROKE} strokeWidth="1.4" />
        <path d="M143 136 L146 188 L162 188 L159 136 Z" fill={DEPTH} stroke={STROKE} strokeWidth="1.4" />

        {/* Highlighted upper back / scapula */}
        <motion.path
          d="M120 78 L136 88 L134 112 L119 102 Z M160 78 L144 88 L146 112 L161 102 Z"
          fill={EMERALD}
          animate={{ opacity: isEnd ? 1 : 0.45 }}
          transition={{ duration: 0.4 }}
        />

        {/* Animated Arms: Phase 0 = Y overhead, Phase 1 = W bent elbows pulled to ribs */}
        <motion.path
          fill="none"
          stroke={BODY}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 116 78 L 94 106 L 78 82'
              : 'M 116 78 L 100 54 L 86 34',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 116 78 L 94 106 L 78 82'
              : 'M 116 78 L 100 54 L 86 34',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />

        <motion.path
          fill="none"
          stroke={BODY}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 164 78 L 186 106 L 202 82'
              : 'M 164 78 L 180 54 L 194 34',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 164 78 L 186 106 L 202 82'
              : 'M 164 78 L 180 54 L 194 34',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 3. DEAD BUG — Clear side-profile opposite arm + leg extension
  if (visualKey === 'dead_bug') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire Dead Bug">
        <rect width="280" height="200" fill={BG} />
        <line x1="24" y1="168" x2="256" y2="168" stroke="#1F2A3C" strokeWidth="2" />
        {/* Head & flat back pressed to floor */}
        <circle cx="80" cy="150" r="13" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
        <rect x="92" y="144" width="76" height="20" rx="10" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
        {/* Core highlight */}
        <rect x="114" y="146" width="38" height="14" rx="6" fill={EMERALD} opacity="0.9" />

        {/* Fixed upright arm & 90° leg (stay still) */}
        <path d="M102 146 L102 92" stroke={DEPTH} strokeWidth="10" strokeLinecap="round" />
        <path d="M162 148 L162 106 L200 106" fill="none" stroke={DEPTH} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />

        {/* Trajectory arcs */}
        <path d="M98 94 A 52 52 0 0 0 48 144" fill="none" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <path d="M204 106 A 56 56 0 0 1 238 152" fill="none" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />

        {/* Animated extending arm */}
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="10"
          strokeLinecap="round"
          animate={{ d: isEnd ? 'M 102 146 L 44 146' : 'M 102 146 L 102 92' }}
          transition={{ duration: 0.75, ease: 'easeInOut' }}
        />

        {/* Animated extending opposite leg */}
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd ? 'M 162 152 L 238 154 L 246 154' : 'M 162 152 L 162 108 L 200 108',
          }}
          transition={{ duration: 0.75, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 4. GLUTE BRIDGE — Clear hip thrust vertical arrow
  if (visualKey === 'glute_bridge') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire Pont fessier">
        <rect width="280" height="200" fill={BG} />
        <line x1="24" y1="168" x2="256" y2="168" stroke="#1F2A3C" strokeWidth="2" />
        <path d="M138 144 L138 92" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="138,86 132,96 144,96" fill={CYAN} />
        <circle cx="62" cy="152" r="13" fill={BODY} stroke={STROKE} strokeWidth="1.6" />

        <motion.path
          fill="none"
          stroke={BODY}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 76 156 L 138 112 L 186 112 L 206 164'
              : 'M 76 156 L 138 158 L 184 114 L 206 164',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="144"
          r="13"
          fill={EMERALD}
          animate={{ cy: isEnd ? 114 : 156, opacity: isEnd ? 1 : 0.6 }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 5. BULGARIAN SQUAT & SQUAT & REVERSE LUNGE — Clean vertical descent & drive
  if (visualKey === 'bulgarian_squat' || visualKey === 'squat' || visualKey === 'reverse_lunge') {
    const isBulgarian = visualKey === 'bulgarian_squat';
    const isLunge = visualKey === 'reverse_lunge';
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire jambes">
        <rect width="280" height="200" fill={BG} />
        <line x1="24" y1="176" x2="256" y2="176" stroke="#1F2A3C" strokeWidth="2" />
        {isBulgarian && (
          <rect x="182" y="130" width="54" height="46" rx="6" fill="#182233" stroke="#334155" strokeWidth="1.6" />
        )}
        {/* Vertical cue arrow */}
        <path d="M56 76 L56 126" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="56,132 51,122 61,122" fill={CYAN} />
        <polygon points="56,70 51,80 61,80" fill={EMERALD} />

        {/* Animated torso & thighs */}
        <motion.g animate={{ y: isEnd ? 28 : 0 }} transition={{ duration: 0.75, ease: 'easeInOut' }}>
          <circle cx="122" cy="48" r="13" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
          <path d="M122 64 L126 106" stroke={BODY} strokeWidth="18" strokeLinecap="round" />
        </motion.g>

        {/* Front leg flexing */}
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="14"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd
              ? 'M 126 132 L 88 134 L 88 172'
              : 'M 126 104 L 106 138 L 96 172',
          }}
          transition={{ duration: 0.75, ease: 'easeInOut' }}
        />

        {/* Back leg (for Bulgarian or Lunge) */}
        {(isBulgarian || isLunge) && (
          <motion.path
            fill="none"
            stroke={BODY}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{
              d: isBulgarian
                ? isEnd
                  ? 'M 126 132 L 154 162 L 194 128'
                  : 'M 126 104 L 158 134 L 194 128'
                : isEnd
                  ? 'M 126 132 L 154 164 L 194 170'
                  : 'M 126 104 L 146 140 L 164 172',
            }}
            transition={{ duration: 0.75, ease: 'easeInOut' }}
          />
        )}
      </svg>
    );
  }

  // 6. PUSHUP — Clean chest lower & press
  if (visualKey === 'pushup') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire pompes">
        <rect width="280" height="200" fill={BG} />
        <line x1="24" y1="168" x2="256" y2="168" stroke="#1F2A3C" strokeWidth="2" />
        <path d="M98 76 L98 118" stroke={CYAN} strokeWidth="2" strokeDasharray="4 4" />
        <polygon points="98,124 93,114 103,114" fill={CYAN} />
        <polygon points="98,70 93,80 103,80" fill={EMERALD} />

        {/* Rigid plank line anchored mathematically at toes (222, 162) */}
        <motion.line
          x2="222"
          y2="162"
          stroke={BODY}
          strokeWidth="16"
          strokeLinecap="round"
          animate={{
            x1: isEnd ? 84 : 88,
            y1: isEnd ? 136 : 100,
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
        <motion.line
          stroke={EMERALD}
          strokeWidth="11"
          strokeLinecap="round"
          animate={{
            x1: isEnd ? 92 : 96,
            y1: isEnd ? 138 : 104,
            x2: isEnd ? 148 : 150,
            y2: isEnd ? 148 : 129,
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
        <motion.circle
          r="12"
          fill={BODY}
          stroke={STROKE}
          strokeWidth="1.6"
          animate={{
            cx: isEnd ? 66 : 72,
            cy: isEnd ? 132 : 92,
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />

        {/* Arm bending cleanly */}
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            d: isEnd ? 'M 96 134 L 116 146 L 96 164' : 'M 96 106 L 96 136 L 96 164',
          }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 7. CAT-COW — Spine arch vs hollow
  if (visualKey === 'cat_cow') {
    return (
      <svg viewBox="0 0 280 200" className="h-full w-full select-none" role="img" aria-label="Trajectoire dos rond dos creux">
        <rect width="280" height="200" fill={BG} />
        <line x1="24" y1="168" x2="256" y2="168" stroke="#1F2A3C" strokeWidth="2" />
        <path d="M90 112 L90 164 L58 164" fill="none" stroke={BODY} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M188 112 L188 164 L202 164" fill="none" stroke={BODY} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        <motion.path
          fill="none"
          stroke={EMERALD}
          strokeWidth="14"
          strokeLinecap="round"
          animate={{
            d: isEnd ? 'M 90 112 Q 139 140 188 112' : 'M 90 112 Q 139 76 188 112',
          }}
          transition={{ duration: 0.85, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="208"
          r="12"
          fill={BODY}
          stroke={STROKE}
          strokeWidth="1.6"
          animate={{ cy: isEnd ? 102 : 126 }}
          transition={{ duration: 0.85, ease: 'easeInOut' }}
        />
      </svg>
    );
  }

  // 8. DEFAULT CLEAN VISUAL FOR STATIC / STRETCH MOVES (plank, child_pose, joint_rotations, quad_stretch)
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#0A0F15] p-2">
      <motion.div
        animate={{ scale: isEnd ? 1.03 : 0.99 }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
        className="h-44 w-44 overflow-hidden rounded-2xl border border-emerald-400/25"
      >
        {visualKey === 'quad_stretch' ? (
          <svg viewBox="0 0 280 200" className="h-full w-full bg-[#0A0F15]">
            <line x1="24" y1="184" x2="256" y2="184" stroke="#1F2A3C" strokeWidth="2" />
            <circle cx="132" cy="36" r="12" fill={BODY} stroke={STROKE} strokeWidth="1.6" />
            <line x1="132" y1="50" x2="132" y2="108" stroke={BODY} strokeWidth="18" strokeLinecap="round" />
            <line x1="128" y1="108" x2="124" y2="180" stroke={DEPTH} strokeWidth="12" strokeLinecap="round" />
            <motion.path
              fill="none"
              stroke={EMERALD}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              animate={{
                d: isEnd ? 'M 136 108 L 138 148 L 166 116' : 'M 136 108 L 144 148 L 178 130',
              }}
              transition={{ duration: 0.8 }}
            />
            <motion.path
              fill="none"
              stroke={BODY}
              strokeWidth="9"
              strokeLinecap="round"
              animate={{
                d: isEnd ? 'M 138 66 L 166 114' : 'M 138 66 L 176 128',
              }}
              transition={{ duration: 0.8 }}
            />
          </svg>
        ) : (
          <img
            src={`/assets/exercises/${visualKey}.png`}
            alt={visualKey}
            className="h-full w-full object-cover"
          />
        )}
      </motion.div>
    </div>
  );
}
