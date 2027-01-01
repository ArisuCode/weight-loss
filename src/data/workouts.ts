import type { ProgressionOverride } from '../store/types';

export type ExerciseVisualKey =
  | 'pushup'
  | 'squat'
  | 'bulgarian_squat'
  | 'glute_bridge'
  | 'superman_pull'
  | 'reverse_snow_angel'
  | 'dead_bug'
  | 'plank'
  | 'child_pose'
  | 'joint_rotations'
  | 'reverse_lunge'
  | 'cat_cow'
  | 'quad_stretch';

export interface TempoConfig {
  downSec: number;
  holdSec: number;
  upSec: number;
  label: string;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  visualKey: ExerciseVisualKey;
  mode: 'reps' | 'time';
  baseReps?: number;
  repsLabel?: string; // e.g., "par jambe" or "par côté"
  baseDurationSec?: number;
  cue1: string;
  cue2: string;
  tempo?: TempoConfig;
  progressiveType?: 'reps' | 'time';
  supportsWeight?: boolean;
}

export interface WorkoutBlockDefinition {
  id: string;
  title: string;
  subtitle: string;
  accent: 'emerald' | 'cyan' | 'amber';
  rounds: number;
  restBetweenRoundsSec: number;
  estimatedMinutes: number;
  exercises: ExerciseDefinition[];
}

export const RENFO_CHAMBRE_BLOCKS: WorkoutBlockDefinition[] = [
  {
    id: 'warmup',
    title: 'Échauffement',
    subtitle: 'Mobilité douce & activation articulaire',
    accent: 'cyan',
    rounds: 1,
    restBetweenRoundsSec: 0,
    estimatedMinutes: 3,
    exercises: [
      {
        id: 'joint_rotations',
        name: 'Rotations articulaires',
        visualKey: 'joint_rotations',
        mode: 'time',
        baseDurationSec: 30,
        cue1: 'Cercles lents et complets des épaules, hanches puis chevilles.',
        cue2: 'Respire calmement, aucun mouvement brusque.',
      },
      {
        id: 'warmup_squats',
        name: 'Squats lents',
        visualKey: 'squat',
        mode: 'reps',
        baseReps: 15,
        cue1: 'Poids sur tout le pied, genoux alignés avec les orteils.',
        cue2: 'Garde la poitrine fière et descends sous contrôle.',
      },
      {
        id: 'reverse_lunge',
        name: 'Fentes arrière légères',
        visualKey: 'reverse_lunge',
        mode: 'reps',
        baseReps: 10,
        repsLabel: '5 / jambe',
        cue1: 'Recule doucement le pied sans cogner le genou au sol.',
        cue2: 'Buste droit, pousse par le talon avant pour remonter.',
      },
      {
        id: 'cat_cow',
        name: 'Dos rond / Dos creux',
        visualKey: 'cat_cow',
        mode: 'reps',
        baseReps: 10,
        cue1: 'Expire en arrondissant le dos, inspire en creusant doucement.',
        cue2: 'Garde les bras tendus sous les épaules, nuque détendue.',
      },
    ],
  },
  {
    id: 'legs',
    title: 'Jambes & Fessiers',
    subtitle: 'Force unilatérale silencieuse',
    accent: 'emerald',
    rounds: 3,
    restBetweenRoundsSec: 60,
    estimatedMinutes: 9,
    exercises: [
      {
        id: 'bulgarian_squat',
        name: 'Squats bulgares',
        visualKey: 'bulgarian_squat',
        mode: 'reps',
        baseReps: 10,
        repsLabel: 'par jambe',
        cue1: 'Pied arrière sur bord de lit ou chaise, buste légèrement incliné.',
        cue2: 'Descente contrôlée en 3s, poussée franche sur le talon avant.',
        tempo: {
          downSec: 3,
          holdSec: 0,
          upSec: 1,
          label: '3s descente / 1s montée',
        },
        progressiveType: 'reps',
        supportsWeight: true,
      },
      {
        id: 'glute_bridge',
        name: 'Pont fessier au sol',
        visualKey: 'glute_bridge',
        mode: 'reps',
        baseReps: 15,
        cue1: 'Serre fort les fessiers et tiens 2 secondes en haut.',
        cue2: 'Ne cambre pas le bas du dos : aligne genoux, hanches et épaules.',
        tempo: {
          downSec: 2,
          holdSec: 2,
          upSec: 1,
          label: '1s montée / 2s pause haut',
        },
        progressiveType: 'reps',
        supportsWeight: true,
      },
    ],
  },
  {
    id: 'back',
    title: 'Dos & Posture',
    subtitle: 'Chaîne postérieure & ouverture épaules',
    accent: 'emerald',
    rounds: 3,
    restBetweenRoundsSec: 50,
    estimatedMinutes: 8,
    exercises: [
      {
        id: 'superman_pull',
        name: 'Tirages Superman (W-Pulls)',
        visualKey: 'superman_pull',
        mode: 'reps',
        baseReps: 12,
        cue1: 'Nuque alignée, regarde le sol pendant tout le mouvement.',
        cue2: 'Tire les coudes vers les côtes et serre les omoplates 2s.',
        tempo: {
          downSec: 2,
          holdSec: 2,
          upSec: 1,
          label: 'Contraction omoplates 2s',
        },
        progressiveType: 'reps',
      },
      {
        id: 'reverse_snow_angel',
        name: 'Anges inversés au sol',
        visualKey: 'reverse_snow_angel',
        mode: 'reps',
        baseReps: 10,
        cue1: 'Bras tendus ras du sol, paumes vers le bas puis rotation lente.',
        cue2: 'Exécution très lente sans à-coups, épaules loin des oreilles.',
        tempo: {
          downSec: 3,
          holdSec: 1,
          upSec: 3,
          label: 'Tempo très lent',
        },
        progressiveType: 'reps',
      },
    ],
  },
  {
    id: 'core',
    title: 'Abdos & Gainage profond',
    subtitle: 'Stabilité lombaire & transverse',
    accent: 'amber',
    rounds: 3,
    restBetweenRoundsSec: 45,
    estimatedMinutes: 6,
    exercises: [
      {
        id: 'dead_bug',
        name: 'Dead Bug',
        visualKey: 'dead_bug',
        mode: 'reps',
        baseReps: 10,
        repsLabel: 'par côté',
        cue1: 'Ne décolle jamais le bas du dos du sol pendant l’extension.',
        cue2: 'Expire lentement quand le bras et la jambe opposés s’allongent.',
        tempo: {
          downSec: 2,
          holdSec: 1,
          upSec: 2,
          label: 'Contrôle respiratoire',
        },
        progressiveType: 'reps',
      },
      {
        id: 'plank',
        name: 'Planche active',
        visualKey: 'plank',
        mode: 'time',
        baseDurationSec: 45,
        cue1: 'Coudes sous les épaules, nuque neutre dans le prolongement du dos.',
        cue2: 'Rétroversion du bassin : contracte fessiers et abdos ensemble.',
        progressiveType: 'time',
      },
    ],
  },
  {
    id: 'cooldown',
    title: 'Retour au calme',
    subtitle: 'Relâchement & récupération',
    accent: 'cyan',
    rounds: 1,
    restBetweenRoundsSec: 0,
    estimatedMinutes: 2,
    exercises: [
      {
        id: 'child_pose',
        name: 'Posture de l’enfant',
        visualKey: 'child_pose',
        mode: 'time',
        baseDurationSec: 45,
        cue1: 'Assieds-toi sur les talons et allonge loin les bras au sol.',
        cue2: 'Respire profondément dans le bas du dos pour relâcher.',
      },
      {
        id: 'quad_stretch_left',
        name: 'Étirement quadriceps (Gauche)',
        visualKey: 'quad_stretch',
        mode: 'time',
        baseDurationSec: 30,
        cue1: 'Ramène le talon vers la fesse sans creuser les lombaires.',
        cue2: 'Garde les deux genoux proches l’un de l’autre.',
      },
      {
        id: 'quad_stretch_right',
        name: 'Étirement quadriceps (Droite)',
        visualKey: 'quad_stretch',
        mode: 'time',
        baseDurationSec: 30,
        cue1: 'Ramène le talon vers la fesse sans creuser les lombaires.',
        cue2: 'Épaule basse, respiration calme et régulière.',
      },
    ],
  },
];

export interface WorkoutStep {
  id: string;
  kind: 'exercise' | 'rest';
  blockId: string;
  blockTitle: string;
  blockAccent: WorkoutBlockDefinition['accent'];
  round: number;
  totalRounds: number;
  exercise?: ExerciseDefinition;
  targetReps?: number;
  targetDurationSec?: number;
  nextExerciseName?: string;
}

export function getEffectiveReps(
  ex: ExerciseDefinition,
  overrides: Record<string, ProgressionOverride>,
): number {
  const base = ex.baseReps ?? 10;
  const bonus = overrides[ex.id]?.bonusReps ?? 0;
  return base + bonus;
}

export function getEffectiveDuration(
  ex: ExerciseDefinition,
  overrides: Record<string, ProgressionOverride>,
): number {
  const base = ex.baseDurationSec ?? 30;
  const bonus = overrides[ex.id]?.bonusSec ?? 0;
  return base + bonus;
}

export function buildRenfoSteps(
  overrides: Record<string, ProgressionOverride>,
): WorkoutStep[] {
  const steps: WorkoutStep[] = [];

  for (let bIdx = 0; bIdx < RENFO_CHAMBRE_BLOCKS.length; bIdx++) {
    const block = RENFO_CHAMBRE_BLOCKS[bIdx];
    for (let round = 1; round <= block.rounds; round++) {
      for (let eIdx = 0; eIdx < block.exercises.length; eIdx++) {
        const ex = block.exercises[eIdx];
        const targetReps = ex.mode === 'reps' ? getEffectiveReps(ex, overrides) : undefined;
        const targetDurationSec =
          ex.mode === 'time' ? getEffectiveDuration(ex, overrides) : undefined;

        steps.push({
          id: `${block.id}-r${round}-${ex.id}`,
          kind: 'exercise',
          blockId: block.id,
          blockTitle: block.title,
          blockAccent: block.accent,
          round,
          totalRounds: block.rounds,
          exercise: ex,
          targetReps,
          targetDurationSec,
        });
      }

      // Add rest after each round except the very last step of a 1-round block
      const isLastBlock = bIdx === RENFO_CHAMBRE_BLOCKS.length - 1;
      const isLastRound = round === block.rounds;
      if (block.restBetweenRoundsSec > 0 && !(isLastBlock && isLastRound)) {
        const nextEx = !isLastRound
          ? block.exercises[0]?.name
          : RENFO_CHAMBRE_BLOCKS[bIdx + 1]?.exercises[0]?.name;
        steps.push({
          id: `${block.id}-r${round}-rest`,
          kind: 'rest',
          blockId: block.id,
          blockTitle: block.title,
          blockAccent: block.accent,
          round,
          totalRounds: block.rounds,
          targetDurationSec: block.restBetweenRoundsSec,
          nextExerciseName: nextEx,
        });
      }
    }
  }

  return steps;
}

export const PROGRESSIVE_EXERCISE_IDS = [
  'bulgarian_squat',
  'glute_bridge',
  'superman_pull',
  'reverse_snow_angel',
  'dead_bug',
  'plank',
];

export const RENFO_TOTAL_MINUTES = 28;
