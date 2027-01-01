import type { ExerciseVisualKey } from './workouts';

export interface ExerciseGuide {
  visualKey: ExerciseVisualKey;
  title: string;
  viewHint: string;
  muscles: string[];
  phase1Label: string;
  phase2Label: string;
  startPosition: string;
  steps: [string, string, string];
  breathing: string;
  commonMistake: string;
  youtubeQuery: string;
}

export const EXERCISE_GUIDES: Record<ExerciseVisualKey, ExerciseGuide> = {
  pushup: {
    visualKey: 'pushup',
    title: 'Pompes',
    viewHint: 'Vue de profil',
    muscles: ['Pectoraux', 'Triceps', 'Épaules', 'Gainage'],
    phase1Label: 'Bras tendus',
    phase2Label: 'Poitrine bas',
    startPosition:
      'Mains légèrement plus larges que les épaules, corps gainé bien droit des talons jusqu’à la tête.',
    steps: [
      'Fléchis les coudes vers l’arrière à ~45° (pas complètement sur les côtés) en gardant le corps rigide.',
      'Descends jusqu’à frôler le sol avec la poitrine tout en gardant les abdos et fessiers serrés.',
      'Pousse fermement dans le sol pour revenir bras tendus sans cambrer le bas du dos.',
    ],
    breathing: 'Inspire en descendant · Expire en poussant.',
    commonMistake: 'Laisser tomber le bassin ou écarter les coudes en « T » à 90°.',
    youtubeQuery: 'comment faire des pompes technique parfaite musculation',
  },
  squat: {
    visualKey: 'squat',
    title: 'Squats',
    viewHint: 'Vue de profil',
    muscles: ['Quadriceps', 'Fessiers', 'Gainage'],
    phase1Label: 'Debout',
    phase2Label: 'Cuisses parallèles',
    startPosition:
      'Pieds écartés largeur d’épaules, pointes légèrement ouvertes vers l’extérieur, buste fier.',
    steps: [
      'Pousse les hanches vers l’arrière comme pour t’asseoir sur une chaise imaginaire, bras tendus devant pour l’équilibre.',
      'Descends sous contrôle jusqu’à ce que les cuisses soient parallèles au sol, genoux dans l’axe des orteils.',
      'Pousse fort sur tout le pied (surtout le talon) pour remonter et contracter les fessiers en haut.',
    ],
    breathing: 'Inspire à la descente · Expire à la remontée.',
    commonMistake: 'Décoller les talons ou laisser les genoux rentrer vers l’intérieur.',
    youtubeQuery: 'comment faire un squat au poids du corps technique',
  },
  bulgarian_squat: {
    visualKey: 'bulgarian_squat',
    title: 'Squats bulgares',
    viewHint: 'Vue de profil',
    muscles: ['Quadriceps avant', 'Fessiers', 'Stabilité'],
    phase1Label: 'Haut',
    phase2Label: 'Descente 3s',
    startPosition:
      'Dos à un lit ou une chaise, pose le dessus du pied arrière dessus et avance ton pied avant d’un grand pas.',
    steps: [
      'Incline très légèrement le buste vers l’avant et descends lentement en 3 secondes en pliant le genou avant.',
      'Laisse le genou arrière descendre presque à la verticale vers le sol jusqu’à 90° sur la jambe avant.',
      'Pousse fort dans le talon avant en 1 seconde pour remonter, puis fais toutes tes reps avant de changer de jambe.',
    ],
    breathing: 'Inspire pendant les 3s de descente · Expire en poussant.',
    commonMistake: 'Mettre trop de poids sur le pied arrière ou se placer trop près du support.',
    youtubeQuery: 'squat bulgare maison chaise technique execution',
  },
  glute_bridge: {
    visualKey: 'glute_bridge',
    title: 'Pont fessier au sol (Glute Bridge)',
    viewHint: 'Vue de profil',
    muscles: ['Fessiers', 'Ischio-jambiers', 'Lombaires'],
    phase1Label: 'Hanches au sol',
    phase2Label: 'Pause 2s en haut',
    startPosition:
      'Allongé sur le dos, genoux pliés, pieds à plat largeur de hanches, talons proches des fessiers.',
    steps: [
      'Pousse dans les talons pour décoller les hanches jusqu’à aligner genoux, bassin et épaules.',
      'Serre les fessiers au maximum en haut et maintiens la contraction 2 secondes complètes.',
      'Redescends lentement vertèbre par vertèbre jusqu’à effleurer le sol avant de repartir.',
    ],
    breathing: 'Expire en montant les hanches · Inspire en redescendant.',
    commonMistake: 'Cambrer excessivement le bas du dos au lieu de serrer les fessiers.',
    youtubeQuery: 'pont fessier glute bridge technique exercice',
  },
  superman_pull: {
    visualKey: 'superman_pull',
    title: 'Tirages Superman (Prone W-Pulls)',
    viewHint: 'Vue de dessus (au sol)',
    muscles: ['Haut du dos', 'Omoplates', 'Arrière d’épaules'],
    phase1Label: 'Bras en Y devant',
    phase2Label: 'Tirage coudes en W',
    startPosition:
      'Allongé à plat ventre, front à 2 cm du sol (regarde le tapis), bras tendus devant toi en léger « Y ».',
    steps: [
      'Décolle légèrement la poitrine et les bras du sol sans lever la tête ni casser la nuque.',
      'Tire les coudes vers tes côtes pour former un grand « W » en serrant très fort les omoplates pendant 2 secondes.',
      'Retends lentement les bras vers l’avant sans les reposer au sol et enchaîne.',
    ],
    breathing: 'Expire en tirant les coudes vers les côtes · Inspire en tendant les bras.',
    commonMistake: 'Relever le menton vers l’avant (crispation cervicale) ou faire des à-coups rapides.',
    youtubeQuery: 'prone w pull superman pull exercice dos au sol',
  },
  reverse_snow_angel: {
    visualKey: 'reverse_snow_angel',
    title: 'Anges inversés au sol (Reverse Snow Angels)',
    viewHint: 'Vue de dessus (au sol)',
    muscles: ['Trapèzes', 'Rhomboïdes', 'Arrière d’épaules'],
    phase1Label: 'Mains devant la tête',
    phase2Label: 'Balayage vers hanches',
    startPosition:
      'Allongé à plat ventre, front proche du sol, bras tendus devant la tête, paumes vers le sol, mains décollées de quelques centimètres.',
    steps: [
      'En gardant les bras bien tendus et décollés du sol, fais un grand demi-cercle très lent vers les côtés.',
      'Continue le balayage jusqu’à ramener tes mains près des hanches (comme un ange dans le sable) en tournant les paumes vers le haut et en serrant les omoplates.',
      'Maintiens 1 seconde près des hanches puis reviens très lentement par le même arc de cercle sans toucher le sol.',
    ],
    breathing: 'Expire pendant le balayage vers les hanches · Inspire au retour vers la tête.',
    commonMistake: 'Aller trop vite, plier les coudes ou laisser les mains traîner sur le sol.',
    youtubeQuery: 'reverse snow angels exercice dos demonstration',
  },
  dead_bug: {
    visualKey: 'dead_bug',
    title: 'Dead Bug',
    viewHint: 'Vue de profil',
    muscles: ['Abdos profonds (transverse)', 'Stabilité lombaire'],
    phase1Label: 'Position table 90°',
    phase2Label: 'Bras & jambe opposés',
    startPosition:
      'Allongé sur le dos, bras tendus vers le plafond, genoux pliés à 90° au-dessus des hanches, bas du dos plaqué au sol.',
    steps: [
      'Allonge lentement le bras droit derrière la tête EN MÊME TEMPS que la jambe gauche près du sol.',
      'Garde le bas du dos collé au sol (aucun espace sous les lombaires) et le bras/genou opposés immobiles.',
      'Ramène sous contrôle en position de départ, puis alterne avec le bras gauche et la jambe droite.',
    ],
    breathing: 'Expire lentement pendant l’extension · Inspire en revenant au centre.',
    commonMistake: 'Décoller le bas du dos quand la jambe descend (si ça arrive, descends moins bas).',
    youtubeQuery: 'dead bug exercice abdos technique execution',
  },
  plank: {
    visualKey: 'plank',
    title: 'Planche active (Gainage)',
    viewHint: 'Vue de profil',
    muscles: ['Abdos', 'Obliques', 'Fessiers', 'Épaules'],
    phase1Label: 'Alignement neutre',
    phase2Label: 'Tension active',
    startPosition:
      'En appui sur les avant-bras, coudes pile sous les épaules, pointes de pieds ancrées, regard entre les mains.',
    steps: [
      'Rentre légèrement le bassin (rétroversion) et contracte volontairement les fessiers et les quadriceps.',
      'Repousse le sol avec les avant-bras pour éviter que les omoplates s’affaissent.',
      'Maintiens une respiration calme et régulière pendant toute la durée du chrono sans creuser les reins.',
    ],
    breathing: 'Respiration fluide et contrôlée (ne bloque jamais ta respiration).',
    commonMistake: 'Laisser les hanches s’affaisser vers le sol ou lever les fesses trop haut en pyramide.',
    youtubeQuery: 'gainage planche position parfaite abdos',
  },
  child_pose: {
    visualKey: 'child_pose',
    title: 'Posture de l’enfant',
    viewHint: 'Vue de profil',
    muscles: ['Bas du dos', 'Grand dorsal', 'Épaules'],
    phase1Label: 'Relâchement',
    phase2Label: 'Respiration profonde',
    startPosition:
      'À genoux au sol, gros orteils joints, assieds tes fessiers sur tes talons.',
    steps: [
      'Penche doucement le buste entre les cuisses et allonge tes bras loin devant toi sur le sol.',
      'Pose le front vers le sol et laisse les épaules s’enfoncer naturellement sans forcer.',
      'Prends de longues respirations profondes en sentant le bas du dos se détendre à chaque expiration.',
    ],
    breathing: 'Inspire 4s par le nez · Expire 6s doucement.',
    commonMistake: 'Garder les épaules crispées ou retenir la respiration.',
    youtubeQuery: 'posture de l enfant balasana etirement dos',
  },
  joint_rotations: {
    visualKey: 'joint_rotations',
    title: 'Rotations articulaires',
    viewHint: 'Vue de face',
    muscles: ['Épaules', 'Hanches', 'Chevilles'],
    phase1Label: 'Épaules & bras',
    phase2Label: 'Hanches & chevilles',
    startPosition:
      'Debout, pieds largeur d’épaules, posture détendue et colonne allongée.',
    steps: [
      'Fais 5 grands cercles lents des épaules vers l’arrière puis 5 vers l’avant.',
      'Mains sur les hanches, dessine 5 cercles amples du bassin dans chaque sens.',
      'Termine par quelques rotations douces de chaque cheville sur la pointe du pied.',
    ],
    breathing: 'Respiration naturelle et calme pendant toute la mobilisation.',
    commonMistake: 'Tourner trop vite ou faire des mouvements secs à froid.',
    youtubeQuery: 'echauffement rotations articulaires epaules hanches chevilles',
  },
  reverse_lunge: {
    visualKey: 'reverse_lunge',
    title: 'Fentes arrière légères',
    viewHint: 'Vue de profil',
    muscles: ['Quadriceps', 'Fessiers', 'Mobilité hanches'],
    phase1Label: 'Debout',
    phase2Label: 'Pas arrière 90°',
    startPosition:
      'Debout, pieds largeur de hanches, mains sur les hanches ou devant la poitrine.',
    steps: [
      'Recule un pied d’un grand pas souple en gardant le buste bien droit.',
      'Plie les deux genoux à ~90° en frôlant le sol avec le genou arrière sans le cogner.',
      'Pousse dans le talon avant pour revenir debout, puis alterne de jambe.',
    ],
    breathing: 'Inspire en reculant · Expire en revenant debout.',
    commonMistake: 'Marcher sur une seule ligne étroite (perte d’équilibre) ou laisser le genou claquer au sol.',
    youtubeQuery: 'fente arriere exercice jambes technique',
  },
  cat_cow: {
    visualKey: 'cat_cow',
    title: 'Dos rond / Dos creux (Cat-Cow)',
    viewHint: 'Vue de profil',
    muscles: ['Colonne vertébrale', 'Mobilité dorsale', 'Lombaires'],
    phase1Label: 'Dos rond (Chat)',
    phase2Label: 'Dos creux (Vache)',
    startPosition:
      'À quatre pattes, mains exactement sous les épaules et genoux sous les hanches.',
    steps: [
      'Dos rond : expire en rentrant le nombril, repousse le sol avec les mains et relâche la tête.',
      'Dos creux : inspire en creusant doucement le dos, ouvre la poitrine et lève légèrement le regard.',
      'Enchaîne les deux positions lentement et fluidement sans jamais forcer en fin d’amplitude.',
    ],
    breathing: 'Expire sur le dos rond · Inspire sur le dos creux.',
    commonMistake: 'Plier les coudes ou creuser brutalement le bas du dos.',
    youtubeQuery: 'dos rond dos creux cat cow mobilite colonne',
  },
  quad_stretch: {
    visualKey: 'quad_stretch',
    title: 'Étirement quadriceps',
    viewHint: 'Vue de profil',
    muscles: ['Quadriceps', 'Fléchisseurs de hanche'],
    phase1Label: 'Saisie cheville',
    phase2Label: 'Étirement doux',
    startPosition:
      'Debout bien droit (tu peux poser une main au mur ou sur une chaise pour l’équilibre).',
    steps: [
      'Plie un genou et attrape le dessus du pied ou la cheville derrière toi avec la main du même côté.',
      'Rapproche les deux genoux l’un contre l’autre et pousse légèrement le bassin vers l’avant.',
      'Maintiens l’étirement doux 30 secondes sans à-coups, puis change de jambe.',
    ],
    breathing: 'Respire lentement et relâche la cuisse à chaque expiration.',
    commonMistake: 'Écarter le genou sur le côté ou cambrer le bas du dos.',
    youtubeQuery: 'etirement quadriceps debout bonne posture',
  },
};
