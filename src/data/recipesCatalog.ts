import { Ionicons } from '@expo/vector-icons';

import { getAllergenDisplayName } from '@/data/allergensCatalog';
import { type Language } from '@/i18n/translations';
import { type CatalogAllergenId, type FamilyProfile } from '@/types/profile';

export type RecipeCategory =
  | 'breakfast'
  | 'first'
  | 'second'
  | 'quick'
  | 'dessert';

export type RecipeDifficulty = 'easy' | 'medium';
export type RecipeVerdictLevel = 'safe' | 'warning' | 'danger';

export interface LocalizedText {
  it: string;
  en: string;
}

export interface RecipeIngredient {
  name: LocalizedText;
  quantity: LocalizedText;
  allergenIds?: CatalogAllergenId[];
}

export interface RecipeSubstitution {
  allergenId: CatalogAllergenId;
  tip: LocalizedText;
}

export interface Recipe {
  id: string;
  category: RecipeCategory;
  prepMinutes: number;
  servings: number;
  difficulty: RecipeDifficulty;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accentColor: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  allergens: CatalogAllergenId[];
  traces: CatalogAllergenId[];
  ingredients: RecipeIngredient[];
  steps: {
    it: string[];
    en: string[];
  };
  substitutions?: RecipeSubstitution[];
}

export interface RecipeProfileVerdict {
  profile: FamilyProfile;
  level: RecipeVerdictLevel;
  matchedAllergens: string[];
  matchedTraces: string[];
  matchedAllergenIds: CatalogAllergenId[];
}

export interface RecipeFamilyEvaluation {
  overallLevel: RecipeVerdictLevel;
  perProfile: RecipeProfileVerdict[];
  safeCount: number;
  warningCount: number;
  dangerCount: number;
}

export const RECIPE_FILTER_ALLERGENS: CatalogAllergenId[] = [
  'gluten',
  'lactose',
  'milk',
  'eggs',
  'tree_nuts',
  'peanuts',
  'soy',
  'fish',
];

export const RECIPES_CATALOG: Recipe[] = [
  {
    id: 'risotto-zafferano',
    category: 'first',
    prepMinutes: 25,
    servings: 2,
    difficulty: 'easy',
    icon: 'flame-outline',
    accentColor: '#F59F00',
    title: {
      it: 'Risotto cremoso allo zafferano',
      en: 'Creamy saffron risotto',
    },
    subtitle: {
      it: 'Naturalmente senza glutine, mantecato con olio EVO o burro.',
      en: 'Naturally gluten-free, finished with extra virgin olive oil or butter.',
    },
    allergens: ['milk', 'lactose'],
    traces: ['celery'],
    ingredients: [
      {
        name: { it: 'Riso Carnaroli', en: 'Carnaroli rice' },
        quantity: { it: '180 g', en: '180 g' },
      },
      {
        name: { it: 'Brodo vegetale caldo', en: 'Hot vegetable broth' },
        quantity: { it: '650 ml', en: '650 ml' },
      },
      {
        name: { it: 'Zafferano in pistilli o bustina', en: 'Saffron' },
        quantity: { it: '1 bustina', en: '1 pinch' },
      },
      {
        name: { it: 'Cipolla dorata', en: 'Yellow onion' },
        quantity: { it: '1/2', en: '1/2' },
      },
      {
        name: { it: 'Burro', en: 'Butter' },
        quantity: { it: '25 g', en: '25 g' },
        allergenIds: ['milk', 'lactose'],
      },
      {
        name: { it: 'Parmigiano grattugiato', en: 'Grated Parmesan' },
        quantity: { it: '30 g', en: '30 g' },
        allergenIds: ['milk'],
      },
    ],
    steps: {
      it: [
        'Trita finemente la cipolla e falla appassire in casseruola con un filo d’olio.',
        'Aggiungi il riso e tostalo per 2 minuti mescolando.',
        'Unisci il brodo caldo un mestolo alla volta per circa 16 minuti.',
        'Sciogli lo zafferano in mezzo mestolo di brodo e versalo a 3 minuti dalla fine.',
        'Spegni il fuoco e manteca con burro freddo e parmigiano.',
      ],
      en: [
        'Finely chop the onion and gently soften it in a saucepan with a drizzle of olive oil.',
        'Add the rice and toast for 2 minutes while stirring.',
        'Ladle in hot broth gradually for about 16 minutes until tender.',
        'Dissolve the saffron in a little broth and stir it in 3 minutes before the end.',
        'Turn off the heat and fold in cold butter and Parmesan.',
      ],
    },
    substitutions: [
      {
        allergenId: 'lactose',
        tip: {
          it: 'Usa burro senza lattosio o 2 cucchiai di olio extravergine d’oliva; il Parmigiano stagionato oltre 30 mesi è naturalmente privo di lattosio.',
          en: 'Use lactose-free butter or 2 tbsp extra virgin olive oil; Parmesan aged 30+ months is naturally lactose-free.',
        },
      },
      {
        allergenId: 'milk',
        tip: {
          it: 'Manteca a fuoco spento con 2 cucchiai di olio EVO freddo e lievito alimentare in scaglie.',
          en: 'Finish off the heat with 2 tbsp cold extra virgin olive oil and nutritional yeast.',
        },
      },
    ],
  },
  {
    id: 'bowl-quinoa-avocado',
    category: 'quick',
    prepMinutes: 15,
    servings: 2,
    difficulty: 'easy',
    icon: 'leaf-outline',
    accentColor: '#0CA678',
    title: {
      it: 'Bowl mediterranea con quinoa e avocado',
      en: 'Mediterranean quinoa & avocado bowl',
    },
    subtitle: {
      it: 'Piatto unico fresco, leggero e privo dei 14 allergeni principali.',
      en: 'Fresh, balanced one-bowl meal free from all top 14 allergens.',
    },
    allergens: [],
    traces: [],
    ingredients: [
      {
        name: { it: 'Quinoa bianca o tricolore', en: 'White or tri-color quinoa' },
        quantity: { it: '140 g', en: '140 g' },
      },
      {
        name: { it: 'Avocado maturo', en: 'Ripe avocado' },
        quantity: { it: '1', en: '1' },
      },
      {
        name: { it: 'Pomodorini datterini', en: 'Cherry tomatoes' },
        quantity: { it: '150 g', en: '150 g' },
      },
      {
        name: { it: 'Ceci cotti', en: 'Cooked chickpeas' },
        quantity: { it: '160 g', en: '160 g' },
      },
      {
        name: { it: 'Olio EVO, limone e origano', en: 'Olive oil, lemon & oregano' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Sciacqua bene la quinoa sotto acqua corrente e cuocila in acqua bollente per 12 minuti.',
        'Scola la quinoa e lasciala intiepidire in una ciotola.',
        'Taglia a cubetti l’avocado e dividi a metà i pomodorini.',
        'Componi le bowl con quinoa, ceci, pomodorini e avocado.',
        'Condisci con olio EVO, succo di limone, sale e origano.',
      ],
      en: [
        'Rinse the quinoa thoroughly and simmer in boiling water for 12 minutes.',
        'Drain and let cool slightly in a bowl.',
        'Dice the avocado and halve the cherry tomatoes.',
        'Assemble bowls with quinoa, chickpeas, tomatoes, and avocado.',
        'Dress with olive oil, lemon juice, salt, and oregano.',
      ],
    },
  },
  {
    id: 'salmone-limone-patate',
    category: 'second',
    prepMinutes: 25,
    servings: 2,
    difficulty: 'easy',
    icon: 'fish-outline',
    accentColor: '#1098AD',
    title: {
      it: 'Salmone al forno con limone e patate',
      en: 'Baked lemon salmon with potatoes',
    },
    subtitle: {
      it: 'Senza glutine e senza latticini, pronto in una sola teglia.',
      en: 'Gluten-free and dairy-free sheet-pan dinner.',
    },
    allergens: ['fish'],
    traces: [],
    ingredients: [
      {
        name: { it: 'Filetti di salmone', en: 'Salmon fillets' },
        quantity: { it: '2 filetti (300 g)', en: '2 fillets (300 g)' },
        allergenIds: ['fish'],
      },
      {
        name: { it: 'Patate novelle', en: 'Baby potatoes' },
        quantity: { it: '350 g', en: '350 g' },
      },
      {
        name: { it: 'Limone non trattato', en: 'Organic lemon' },
        quantity: { it: '1', en: '1' },
      },
      {
        name: { it: 'Rosmarino, olio EVO e sale', en: 'Rosemary, olive oil & salt' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Preriscalda il forno a 200 °C e taglia le patate a spicchi sottili.',
        'Condisci le patate con olio, rosmarino e sale e infornale per 12 minuti.',
        'Aggiungi i filetti di salmone nella teglia con fettine di limone sopra.',
        'Completa la cottura per altri 12 minuti finché il salmone è tenero.',
      ],
      en: [
        'Preheat the oven to 200 °C and cut the potatoes into thin wedges.',
        'Toss potatoes with olive oil, rosemary, and salt and roast for 12 minutes.',
        'Add the salmon fillets to the pan topped with lemon slices.',
        'Bake for another 12 minutes until the salmon flakes easily.',
      ],
    },
  },
  {
    id: 'pollo-curry-cocco',
    category: 'second',
    prepMinutes: 25,
    servings: 2,
    difficulty: 'easy',
    icon: 'restaurant-outline',
    accentColor: '#E8590C',
    title: {
      it: 'Pollo al curry e latte di cocco',
      en: 'Coconut curry chicken',
    },
    subtitle: {
      it: 'Cremoso senza panna né burro, ideale con riso basmati.',
      en: 'Creamy without dairy, delicious served with basmati rice.',
    },
    allergens: [],
    traces: ['mustard'],
    ingredients: [
      {
        name: { it: 'Petto di pollo a bocconcini', en: 'Diced chicken breast' },
        quantity: { it: '300 g', en: '300 g' },
      },
      {
        name: { it: 'Latte di cocco in lattina', en: 'Canned coconut milk' },
        quantity: { it: '200 ml', en: '200 ml' },
      },
      {
        name: { it: 'Curry dolce in polvere', en: 'Mild curry powder' },
        quantity: { it: '2 cucchiaini', en: '2 tsp' },
      },
      {
        name: { it: 'Riso basmati', en: 'Basmati rice' },
        quantity: { it: '140 g', en: '140 g' },
      },
      {
        name: { it: 'Scalogno e olio EVO', en: 'Shallot & olive oil' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Cuoci il riso basmati per assorbimento mentre prepari il pollo.',
        'Rosola lo scalogno tritato con un filo d’olio, poi aggiungi i bocconcini di pollo.',
        'Unisci il curry dolce e mescola per 1 minuto per sprigionare gli aromi.',
        'Versa il latte di cocco e lascia sobbollire dolcemente per 12 minuti.',
        'Servi caldo accompagnato dal riso basmati.',
      ],
      en: [
        'Cook the basmati rice while preparing the chicken.',
        'Sauté chopped shallot in olive oil, then brown the chicken pieces.',
        'Stir in the curry powder for 1 minute until fragrant.',
        'Pour in the coconut milk and simmer gently for 12 minutes.',
        'Serve hot alongside the basmati rice.',
      ],
    },
    substitutions: [
      {
        allergenId: 'mustard',
        tip: {
          it: 'Alcune miscele di curry contengono senape: usa curcuma, cumino e coriandolo puri certificati.',
          en: 'Some curry blends contain mustard: use pure turmeric, cumin, and coriander instead.',
        },
      },
    ],
  },
  {
    id: 'pasta-pesto-zucchine',
    category: 'first',
    prepMinutes: 20,
    servings: 2,
    difficulty: 'easy',
    icon: 'nutrition-outline',
    accentColor: '#0CA678',
    title: {
      it: 'Pasta al pesto cremoso di zucchine',
      en: 'Pasta with creamy zucchini pesto',
    },
    subtitle: {
      it: 'Senza latte né frutta a guscio: cremosità tutta vegetale.',
      en: 'Dairy-free and nut-free silky green sauce.',
    },
    allergens: ['gluten'],
    traces: [],
    ingredients: [
      {
        name: { it: 'Pasta di grano duro', en: 'Durum wheat pasta' },
        quantity: { it: '180 g', en: '180 g' },
        allergenIds: ['gluten'],
      },
      {
        name: { it: 'Zucchine medie', en: 'Medium zucchinis' },
        quantity: { it: '2', en: '2' },
      },
      {
        name: { it: 'Foglie di basilico fresco', en: 'Fresh basil leaves' },
        quantity: { it: '1 mazzetto', en: '1 bunch' },
      },
      {
        name: { it: 'Olio extravergine d’oliva', en: 'Extra virgin olive oil' },
        quantity: { it: '3 cucchiai', en: '3 tbsp' },
      },
      {
        name: { it: 'Scorza di limone', en: 'Lemon zest' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Taglia le zucchine a rondelle e saltale in padella con olio e un pizzico di sale per 8 minuti.',
        'Cuoci la pasta in acqua salata tenendo da parte un mestolo di acqua di cottura.',
        'Frulla le zucchine tiepide con basilico, olio EVO e poca acqua di cottura fino a ottenere una crema.',
        'Scola la pasta al dente, manteca con la crema di zucchine e completa con scorza di limone.',
      ],
      en: [
        'Slice the zucchinis and sauté in olive oil with a pinch of salt for 8 minutes.',
        'Boil the pasta in salted water, reserving a ladle of cooking water.',
        'Blend warm zucchinis with basil, olive oil, and a splash of pasta water until creamy.',
        'Toss the al dente pasta with the sauce and top with lemon zest.',
      ],
    },
    substitutions: [
      {
        allergenId: 'gluten',
        tip: {
          it: 'Sostituisci la pasta di grano con pasta certificata senza glutine (mais e riso o legumi).',
          en: 'Swap regular wheat pasta for certified gluten-free pasta (corn/rice or legume pasta).',
        },
      },
    ],
  },
  {
    id: 'pancake-senza-lattosio',
    category: 'breakfast',
    prepMinutes: 15,
    servings: 2,
    difficulty: 'easy',
    icon: 'cafe-outline',
    accentColor: '#3B5BDB',
    title: {
      it: 'Pancake soffici con bevanda di riso',
      en: 'Fluffy rice-milk pancakes',
    },
    subtitle: {
      it: 'Colazione pronta in 15 minuti senza latte e senza lattosio.',
      en: '15-minute dairy-free breakfast pancakes.',
    },
    allergens: ['gluten', 'eggs'],
    traces: [],
    ingredients: [
      {
        name: { it: 'Farina tipo 0', en: 'All-purpose wheat flour' },
        quantity: { it: '120 g', en: '120 g' },
        allergenIds: ['gluten'],
      },
      {
        name: { it: 'Uova fresche', en: 'Fresh eggs' },
        quantity: { it: '2', en: '2' },
        allergenIds: ['eggs'],
      },
      {
        name: { it: 'Bevanda di riso', en: 'Rice drink' },
        quantity: { it: '150 ml', en: '150 ml' },
      },
      {
        name: { it: 'Lievito per dolci', en: 'Baking powder' },
        quantity: { it: '1 cucchiaino', en: '1 tsp' },
      },
      {
        name: { it: 'Sciroppo d’acero o frutta fresca', en: 'Maple syrup or fresh fruit' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Sbatti le uova con la bevanda di riso in una ciotola.',
        'Aggiungi farina e lievito setacciati mescolando con una frusta fino a eliminare i grumi.',
        'Scalda una padella antiaderente leggermente unta e versa un mestolino di pastella.',
        'Cuoci 2 minuti per lato finché compaiono le bollicine, poi servi con frutta fresca.',
      ],
      en: [
        'Whisk the eggs and rice drink together in a bowl.',
        'Sift in flour and baking powder and whisk until smooth.',
        'Heat a lightly oiled non-stick pan and pour a small ladle of batter.',
        'Cook 2 minutes per side until golden and serve with fresh fruit.',
      ],
    },
    substitutions: [
      {
        allergenId: 'gluten',
        tip: {
          it: 'Usa 120 g di farina di riso o mix senza glutine per dolci.',
          en: 'Use 120 g rice flour or a gluten-free baking blend.',
        },
      },
      {
        allergenId: 'eggs',
        tip: {
          it: 'Sostituisci le 2 uova con 1 banana matura schiacciata + 1 cucchiaio di olio di semi.',
          en: 'Replace the 2 eggs with 1 mashed ripe banana + 1 tbsp neutral oil.',
        },
      },
    ],
  },
  {
    id: 'porridge-avena-frutti',
    category: 'breakfast',
    prepMinutes: 10,
    servings: 1,
    difficulty: 'easy',
    icon: 'sunny-outline',
    accentColor: '#D6336C',
    title: {
      it: 'Porridge tiepido ai frutti di bosco',
      en: 'Warm berry oat porridge',
    },
    subtitle: {
      it: 'Senza latte, senza uova e rapido da preparare al mattino.',
      en: 'Dairy-free, egg-free quick morning bowl.',
    },
    allergens: [],
    traces: ['gluten', 'tree_nuts'],
    ingredients: [
      {
        name: { it: 'Fiocchi d’avena certificati senza glutine', en: 'Certified gluten-free rolled oats' },
        quantity: { it: '50 g', en: '50 g' },
      },
      {
        name: { it: 'Acqua o bevanda di riso', en: 'Water or rice drink' },
        quantity: { it: '220 ml', en: '220 ml' },
      },
      {
        name: { it: 'Mirtilli e lamponi', en: 'Blueberries & raspberries' },
        quantity: { it: '80 g', en: '80 g' },
      },
      {
        name: { it: 'Cannella e miele o sciroppo d’acero', en: 'Cinnamon & honey or maple syrup' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Metti i fiocchi d’avena e il liquido in un pentolino su fuoco dolce.',
        'Cuoci per 5–6 minuti mescolando spesso finché diventa cremoso.',
        'Trasferisci in una ciotola, aggiungi i frutti di bosco e una spolverata di cannella.',
      ],
      en: [
        'Combine oats and liquid in a small saucepan over gentle heat.',
        'Simmer for 5–6 minutes, stirring often until creamy.',
        'Transfer to a bowl and top with berries and cinnamon.',
      ],
    },
    substitutions: [
      {
        allergenId: 'gluten',
        tip: {
          it: 'Verifica la spiga barrata sulla confezione dell’avena, oppure usa fiocchi di grano saraceno o miglio.',
          en: 'Check for certified gluten-free oats, or swap with buckwheat or millet flakes.',
        },
      },
    ],
  },
  {
    id: 'frittata-zucchine-menta',
    category: 'quick',
    prepMinutes: 15,
    servings: 2,
    difficulty: 'easy',
    icon: 'timer-outline',
    accentColor: '#F59F00',
    title: {
      it: 'Frittata morbida con zucchine e menta',
      en: 'Soft zucchini & mint frittata',
    },
    subtitle: {
      it: 'Salva-cena naturalmente senza glutine e senza latticini.',
      en: 'Quick naturally gluten-free and dairy-free dinner.',
    },
    allergens: ['eggs'],
    traces: [],
    ingredients: [
      {
        name: { it: 'Uova medie', en: 'Medium eggs' },
        quantity: { it: '4', en: '4' },
        allergenIds: ['eggs'],
      },
      {
        name: { it: 'Zucchine chiare', en: 'Zucchinis' },
        quantity: { it: '2', en: '2' },
      },
      {
        name: { it: 'Foglie di menta fresca', en: 'Fresh mint leaves' },
        quantity: { it: '8 foglie', en: '8 leaves' },
      },
      {
        name: { it: 'Olio EVO, sale e pepe', en: 'Olive oil, salt & pepper' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Grattugia o taglia a fettine sottili le zucchine e saltale in padella 5 minuti con olio EVO.',
        'Sbatti le uova con sale, pepe e menta spezzettata a mano.',
        'Versa le uova sulle zucchine, copri con coperchio e cuoci 4 minuti a fuoco basso.',
        'Gira la frittata con l’aiuto di un piatto e dorala per altri 2 minuti.',
      ],
      en: [
        'Thinly slice or grate the zucchinis and sauté in olive oil for 5 minutes.',
        'Beat the eggs with salt, pepper, and torn mint leaves.',
        'Pour over the zucchinis, cover, and cook on low heat for 4 minutes.',
        'Flip with a plate and cook 2 more minutes until set.',
      ],
    },
  },
  {
    id: 'polpette-lenticchie-rosse',
    category: 'second',
    prepMinutes: 30,
    servings: 2,
    difficulty: 'medium',
    icon: 'sparkles-outline',
    accentColor: '#E8590C',
    title: {
      it: 'Polpette di lenticchie rosse al forno',
      en: 'Baked red lentil patties',
    },
    subtitle: {
      it: '100% vegetali, senza uova, senza lattosio e senza glutine.',
      en: 'Plant-based, egg-free, dairy-free, and gluten-free.',
    },
    allergens: [],
    traces: [],
    ingredients: [
      {
        name: { it: 'Lenticchie rosse decorticate', en: 'Split red lentils' },
        quantity: { it: '180 g', en: '180 g' },
      },
      {
        name: { it: 'Carota', en: 'Carrot' },
        quantity: { it: '1', en: '1' },
      },
      {
        name: { it: 'Farina di ceci', en: 'Chickpea flour' },
        quantity: { it: '2 cucchiai', en: '2 tbsp' },
      },
      {
        name: { it: 'Prezzemolo, paprika dolce e olio EVO', en: 'Parsley, sweet paprika & olive oil' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Cuoci le lenticchie rosse in poca acqua per 12 minuti finché assorbono tutto il liquido.',
        'Schiacciale in una ciotola con la carota grattugiata fine, farina di ceci, prezzemolo e paprika.',
        'Forma delle polpette schiacciate e disponile su carta forno con un filo d’olio.',
        'Cuoci in forno statico a 190 °C per 18 minuti girandole a metà cottura.',
      ],
      en: [
        'Simmer the red lentils in just enough water for 12 minutes until dry and soft.',
        'Mash with finely grated carrot, chickpea flour, parsley, and paprika.',
        'Shape into small patties on parchment paper and brush with olive oil.',
        'Bake at 190 °C for 18 minutes, flipping halfway through.',
      ],
    },
  },
  {
    id: 'torta-acqua-limone',
    category: 'dessert',
    prepMinutes: 40,
    servings: 6,
    difficulty: 'easy',
    icon: 'ice-cream-outline',
    accentColor: '#AE3EC9',
    title: {
      it: 'Torta soffice al limone all’acqua',
      en: 'Soft water-based lemon cake',
    },
    subtitle: {
      it: 'Senza latte, senza burro e senza uova: leggera e profumata.',
      en: 'Milk-free, butter-free, and egg-free fluffy lemon cake.',
    },
    allergens: ['gluten'],
    traces: [],
    ingredients: [
      {
        name: { it: 'Farina tipo 0', en: 'All-purpose wheat flour' },
        quantity: { it: '250 g', en: '250 g' },
        allergenIds: ['gluten'],
      },
      {
        name: { it: 'Acqua naturale', en: 'Water' },
        quantity: { it: '230 ml', en: '230 ml' },
      },
      {
        name: { it: 'Zucchero', en: 'Sugar' },
        quantity: { it: '130 g', en: '130 g' },
      },
      {
        name: { it: 'Olio di semi di girasole', en: 'Sunflower oil' },
        quantity: { it: '70 ml', en: '70 ml' },
      },
      {
        name: { it: 'Succo e scorza di limone bio', en: 'Organic lemon juice & zest' },
        quantity: { it: '1 limone', en: '1 lemon' },
      },
      {
        name: { it: 'Lievito per dolci', en: 'Baking powder' },
        quantity: { it: '1 bustina (16 g)', en: '16 g' },
      },
    ],
    steps: {
      it: [
        'Preriscalda il forno a 180 °C e fodera una tortiera da 20 cm.',
        'Mescola acqua, olio, zucchero, succo e scorza di limone fino a sciogliere lo zucchero.',
        'Incorpora farina e lievito setacciati mescolando brevemente con una frusta.',
        'Versa nello stampo e cuoci per 30–35 minuti facendo la prova stecchino.',
      ],
      en: [
        'Preheat the oven to 180 °C and line a 20 cm round cake tin.',
        'Whisk water, oil, sugar, lemon juice, and zest until sugar dissolves.',
        'Fold in sifted flour and baking powder until just smooth.',
        'Pour into the tin and bake for 30–35 minutes until a toothpick comes out clean.',
      ],
    },
    substitutions: [
      {
        allergenId: 'gluten',
        tip: {
          it: 'Sostituisci la farina 0 con 250 g di mix senza glutine per torte soffici.',
          en: 'Swap the wheat flour for 250 g of a gluten-free cake flour blend.',
        },
      },
    ],
  },
  {
    id: 'pasta-ceci-tradizione',
    category: 'first',
    prepMinutes: 25,
    servings: 2,
    difficulty: 'easy',
    icon: 'heart-outline',
    accentColor: '#3B5BDB',
    title: {
      it: 'Pasta e ceci cremosa al rosmarino',
      en: 'Creamy rosemary pasta e ceci',
    },
    subtitle: {
      it: 'Comfort food senza latticini né uova, ricco di proteine vegetali.',
      en: 'Dairy-free, egg-free Italian comfort classic.',
    },
    allergens: ['gluten'],
    traces: ['celery'],
    ingredients: [
      {
        name: { it: 'Pasta corta (ditalini)', en: 'Short pasta (ditalini)' },
        quantity: { it: '150 g', en: '150 g' },
        allergenIds: ['gluten'],
      },
      {
        name: { it: 'Ceci cotti', en: 'Cooked chickpeas' },
        quantity: { it: '240 g', en: '240 g' },
      },
      {
        name: { it: 'Passata di pomodoro', en: 'Tomato passata' },
        quantity: { it: '100 ml', en: '100 ml' },
      },
      {
        name: { it: 'Rosmarino, aglio e olio EVO', en: 'Rosemary, garlic & olive oil' },
        quantity: { it: 'q.b.', en: 'to taste' },
      },
    ],
    steps: {
      it: [
        'Profuma l’olio con uno spicchio d’aglio e un rametto di rosmarino, poi rimuovili.',
        'Aggiungi i ceci e la passata, copri con acqua calda e cuoci 8 minuti.',
        'Frulla un terzo dei ceci per rendere il fondo vellutato.',
        'Cala la pasta direttamente in pentola e portala a cottura mescolando spesso.',
      ],
      en: [
        'Infuse olive oil with garlic and a sprig of rosemary, then discard them.',
        'Add chickpeas and tomato passata, cover with hot water, and simmer 8 minutes.',
        'Blend one third of the chickpeas for a velvety base.',
        'Cook the pasta directly in the pot, stirring frequently until creamy.',
      ],
    },
    substitutions: [
      {
        allergenId: 'gluten',
        tip: {
          it: 'Usa ditalini senza glutine o riso originario per una versione 100% gluten-free.',
          en: 'Use gluten-free short pasta or rice for a 100% gluten-free version.',
        },
      },
    ],
  },
  {
    id: 'mousse-cioccolato-avocado',
    category: 'dessert',
    prepMinutes: 10,
    servings: 2,
    difficulty: 'easy',
    icon: 'star-outline',
    accentColor: '#495057',
    title: {
      it: 'Crema al cacao fondente e banana',
      en: 'Dark cocoa & banana mousse',
    },
    subtitle: {
      it: 'Dessert al cucchiaio in 10 minuti privo di tutti i 14 allergeni.',
      en: '10-minute spoon dessert free from all top 14 allergens.',
    },
    allergens: [],
    traces: ['soy', 'tree_nuts'],
    ingredients: [
      {
        name: { it: 'Avocado maturo', en: 'Ripe avocado' },
        quantity: { it: '1', en: '1' },
      },
      {
        name: { it: 'Banana matura', en: 'Ripe banana' },
        quantity: { it: '1', en: '1' },
      },
      {
        name: { it: 'Cacao amaro in polvere', en: 'Unsweetened cocoa powder' },
        quantity: { it: '25 g', en: '25 g' },
      },
      {
        name: { it: 'Sciroppo d’acero', en: 'Maple syrup' },
        quantity: { it: '2 cucchiai', en: '2 tbsp' },
      },
    ],
    steps: {
      it: [
        'Metti polpa di avocado, banana a rondelle, cacao amaro e sciroppo d’acero nel mixer.',
        'Frulla per 1–2 minuti fino a ottenere una mousse lucida e omogenea.',
        'Dividi in due coppette e lascia riposare in frigo almeno 15 minuti prima di servire.',
      ],
      en: [
        'Place avocado flesh, sliced banana, cocoa powder, and maple syrup in a blender.',
        'Blend for 1–2 minutes until silky and smooth.',
        'Divide into two glasses and chill for 15 minutes before serving.',
      ],
    },
  },
];

export function getRecipeById(id: string): Recipe | undefined {
  return RECIPES_CATALOG.find((item) => item.id === id);
}

export function getRecipeCategoryLabel(
  category: RecipeCategory,
  language: Language
): string {
  const labels: Record<RecipeCategory, LocalizedText> = {
    breakfast: { it: 'Colazione', en: 'Breakfast' },
    first: { it: 'Primi', en: 'First courses' },
    second: { it: 'Secondi', en: 'Mains' },
    quick: { it: 'Veloci', en: 'Quick' },
    dessert: { it: 'Dolci', en: 'Desserts' },
  };
  return labels[category][language];
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function evaluateRecipeForProfile(
  recipe: Recipe,
  profile: FamilyProfile,
  language: Language
): RecipeProfileVerdict {
  const matchedAllergens: string[] = [];
  const matchedTraces: string[] = [];
  const matchedAllergenIds: CatalogAllergenId[] = [];
  let level: RecipeVerdictLevel = 'safe';

  const allIngredientText = normalizeText(
    recipe.ingredients
      .map((ing) => `${ing.name.it} ${ing.name.en}`)
      .join(' ')
  );

  for (const allergen of profile.allergens) {
    const displayName = getAllergenDisplayName(allergen, language);

    if (allergen.catalogId) {
      if (recipe.allergens.includes(allergen.catalogId)) {
        matchedAllergens.push(displayName);
        if (!matchedAllergenIds.includes(allergen.catalogId)) {
          matchedAllergenIds.push(allergen.catalogId);
        }
        level = 'danger';
        continue;
      }

      if (recipe.traces.includes(allergen.catalogId)) {
        matchedTraces.push(displayName);
        if (!matchedAllergenIds.includes(allergen.catalogId)) {
          matchedAllergenIds.push(allergen.catalogId);
        }
        if (allergen.avoidTraces) {
          level = 'danger';
        } else if (level !== 'danger') {
          level = 'warning';
        }
      }
    } else if (allergen.customName?.trim()) {
      const needle = normalizeText(allergen.customName);
      if (needle.length >= 2 && allIngredientText.includes(needle)) {
        matchedAllergens.push(displayName);
        level = 'danger';
      }
    }
  }

  return {
    profile,
    level,
    matchedAllergens,
    matchedTraces,
    matchedAllergenIds,
  };
}

export function evaluateRecipeForFamily(
  recipe: Recipe,
  profiles: FamilyProfile[],
  language: Language
): RecipeFamilyEvaluation {
  const perProfile = profiles.map((profile) =>
    evaluateRecipeForProfile(recipe, profile, language)
  );

  let safeCount = 0;
  let warningCount = 0;
  let dangerCount = 0;

  for (const item of perProfile) {
    if (item.level === 'danger') dangerCount += 1;
    else if (item.level === 'warning') warningCount += 1;
    else safeCount += 1;
  }

  const overallLevel: RecipeVerdictLevel =
    dangerCount > 0 ? 'danger' : warningCount > 0 ? 'warning' : 'safe';

  return {
    overallLevel,
    perProfile,
    safeCount,
    warningCount,
    dangerCount,
  };
}
