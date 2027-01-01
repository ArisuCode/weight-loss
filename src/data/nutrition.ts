export type DinnerTag = 'Express' | 'Économique' | 'Sans cuisson';

export interface DinnerIdea {
  id: string;
  title: string;
  proteinEstimate: string;
  prepTime: string;
  budgetLevel: 'Très éco' | 'Éco' | 'Standard';
  tags: DinnerTag[];
  ingredients: string[];
  benefit: string;
}

export const DINNER_IDEAS: DinnerIdea[] = [
  {
    id: 'eggs_salad',
    title: '3 œufs durs ou omelette légère + crudités',
    proteinEstimate: '~21 g protéines',
    prepTime: '8 min',
    budgetLevel: 'Très éco',
    tags: ['Express', 'Économique'],
    ingredients: ['2 à 3 œufs', 'Concombre, tomate, oignon', '1 filet d’huile + citron', 'Sel, poivre, piment doux'],
    benefit: 'Protéines complètes à haute satiété pour très peu de calories. Idéal pour préserver le muscle le soir.',
  },
  {
    id: 'sardines_bowl',
    title: 'Sardines ou maquereau égouttés + salade fraîche',
    proteinEstimate: '~24 g protéines',
    prepTime: '5 min',
    budgetLevel: 'Très éco',
    tags: ['Express', 'Économique', 'Sans cuisson'],
    ingredients: ['1 boîte de sardines/maquereau (bien égouttée)', 'Tomates & laitue ou chou râpé', 'Citron pressé', '1 petite tranche de pain si besoin'],
    benefit: 'Riche en protéines et oméga-3 anti-inflammatoires. Zéro cuisson, idéal les soirs de fatigue.',
  },
  {
    id: 'niebe_beans',
    title: 'Bol de niébé, haricots ou lentilles peu huilés',
    proteinEstimate: '~18 g protéines',
    prepTime: '15 min',
    budgetLevel: 'Très éco',
    tags: ['Économique'],
    ingredients: ['1 bol de niébé / haricots / lentilles cuits', 'Oignon, tomate fraîche, épices', '1 cuillère à café d’huile max', 'Option : 1 œuf dur par-dessus'],
    benefit: 'Duo fibres + protéines végétales qui calme longtemps la faim nocturne sans pic de sucre.',
  },
  {
    id: 'grilled_chicken',
    title: 'Poulet ou viande grillée + légumes croquants',
    proteinEstimate: '~30 g protéines',
    prepTime: '15 min',
    budgetLevel: 'Standard',
    tags: ['Express'],
    ingredients: ['150 g de blanc/cuisse désossée ou bœuf maigre', 'Épices locales, ail, gingembre', 'Chou, carotte râpée ou haricots verts'],
    benefit: 'Excellente densité protéique pour accélérer la recomposition corporelle après le Renfo Chambre.',
  },
  {
    id: 'yogurt_lait_caille',
    title: 'Yaourt nature ou lait caillé peu sucré + fruit',
    proteinEstimate: '~15 g protéines',
    prepTime: '3 min',
    budgetLevel: 'Éco',
    tags: ['Express', 'Économique', 'Sans cuisson'],
    ingredients: ['1 grand bol de yaourt nature / lait caillé sans sucre ajouté', '1 fruit frais ou poignée de cacahuètes non salées', 'Cannelle ou vanille'],
    benefit: 'Caséine à digestion lente qui soutient la récupération musculaire pendant le sommeil.',
  },
  {
    id: 'tuna_plate',
    title: 'Boîte de thon au naturel + crudités & citron',
    proteinEstimate: '~26 g protéines',
    prepTime: '4 min',
    budgetLevel: 'Éco',
    tags: ['Express', 'Sans cuisson'],
    ingredients: ['1 boîte de thon au naturel égouttée', 'Tomate, concombre, oignon rouge', 'Jus de citron + moutarde ou poivre'],
    benefit: 'Très pauvre en lipides et ultra rapide : l’option de secours parfaite pour éviter les fast-foods le soir.',
  },
];

export const SUGAR_STEP_MESSAGES: Record<number, { label: string; tip: string }> = {
  0: { label: '0 cuillère · Maîtrise totale', tip: 'Superbe habitude ! Ton énergie reste stable toute la matinée.' },
  1: { label: '1 cuillère · Presque au sommet', tip: 'Encore un petit effort sur la durée pour passer à 0.' },
  2: { label: '2 cuillères · Bonne réduction', tip: 'Déjà un vrai gain calorique quotidien sur la semaine.' },
  3: { label: '3 cuillères · Point de départ', tip: 'Objectif progressif : 3 → 2 → 1 → 0 sans frustration.' },
};
