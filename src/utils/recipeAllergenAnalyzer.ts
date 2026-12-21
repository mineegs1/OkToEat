import { type CatalogAllergenId } from '@/types/profile';

interface AllergenRule {
  id: CatalogAllergenId;
  keywords: string[];
  safeExclusions?: string[];
}

const ALLERGEN_RULES: AllergenRule[] = [
  {
    id: 'gluten',
    keywords: [
      'farina',
      'flour',
      'grano',
      'wheat',
      'frumento',
      'pasta',
      'spaghetti',
      'penne',
      'rigatoni',
      'tagliatelle',
      'lasagne',
      'gnocchi',
      'pane',
      'bread',
      'pangrattato',
      'breadcrumbs',
      'couscous',
      'orzo',
      'barley',
      'farro',
      'segale',
      'rye',
      'semola',
      'semolina',
      'noodles',
      'tortilla',
      'biscotti',
      'biscuits',
      'soy sauce',
      'salsa di soia',
      'birra',
      'beer',
      'brioche',
      'focaccia',
      'pizza',
    ],
    safeExclusions: [
      'senza glutine',
      'gluten free',
      'gluten-free',
      'farina di riso',
      'rice flour',
      'farina di mais',
      'cornflour',
      'corn flour',
      'cornstarch',
      'farina di ceci',
      'chickpea flour',
      'farina di mandorle',
      'almond flour',
      'farina di cocco',
      'coconut flour',
      'grano saraceno',
      'buckwheat',
      'rice noodles',
    ],
  },
  {
    id: 'milk',
    keywords: [
      'latte',
      'milk',
      'burro',
      'butter',
      'panna',
      'cream',
      'formaggio',
      'cheese',
      'parmigiano',
      'parmesan',
      'pecorino',
      'grana',
      'mozzarella',
      'ricotta',
      'mascarpone',
      'yogurt',
      'yoghurt',
      'gorgonzola',
      'cheddar',
      'feta',
      'provola',
      'scamorza',
      'fontina',
      'besciamella',
      'bechamel',
      'ghee',
      'siero di latte',
      'whey',
      'stracchino',
      'philadelphia',
    ],
    safeExclusions: [
      'latte di cocco',
      'coconut milk',
      'coconut cream',
      'latte di mandorla',
      'almond milk',
      'latte di soia',
      'soy milk',
      'latte di riso',
      'rice milk',
      'latte di avena',
      'oat milk',
      'burro di arachidi',
      'peanut butter',
      'burro di mandorle',
      'almond butter',
      'burro di cacao',
      'cocoa butter',
      'cream of tartar',
      'cremor tartaro',
      'senza latte',
      'dairy free',
      'dairy-free',
    ],
  },
  {
    id: 'lactose',
    keywords: [
      'latte',
      'milk',
      'burro',
      'butter',
      'panna',
      'cream',
      'mozzarella',
      'ricotta',
      'mascarpone',
      'yogurt',
      'yoghurt',
      'formaggio',
      'cheese',
      'stracchino',
      'besciamella',
      'bechamel',
      'lattosio',
      'lactose',
      'gelato',
      'ice cream',
    ],
    safeExclusions: [
      'senza lattosio',
      'lactose free',
      'lactose-free',
      'delattosato',
      'latte di cocco',
      'coconut milk',
      'coconut cream',
      'latte di mandorla',
      'almond milk',
      'latte di soia',
      'soy milk',
      'latte di riso',
      'rice milk',
      'latte di avena',
      'oat milk',
      'burro di arachidi',
      'peanut butter',
      'burro di cacao',
      'cocoa butter',
      'cream of tartar',
      'cremor tartaro',
    ],
  },
  {
    id: 'eggs',
    keywords: [
      'uova',
      'uovo',
      'tuorlo',
      'tuorli',
      'albume',
      'albumi',
      'egg',
      'eggs',
      'yolk',
      'egg white',
      'maionese',
      'mayonnaise',
      'mayo',
      'meringa',
      'meringue',
    ],
    safeExclusions: ['eggplant', 'senza uova', 'egg free', 'egg-free'],
  },
  {
    id: 'fish',
    keywords: [
      'pesce',
      'fish',
      'salmone',
      'salmon',
      'tonno',
      'tuna',
      'merluzzo',
      'cod',
      'acciughe',
      'acciuga',
      'anchovy',
      'anchovies',
      'alici',
      'branzino',
      'orata',
      'sgombro',
      'mackerel',
      'trota',
      'trout',
      'sardine',
      'sardines',
      'pesce spada',
      'haddock',
      'worcestershire',
      'fish sauce',
    ],
  },
  {
    id: 'crustaceans',
    keywords: [
      'gamberi',
      'gamberetti',
      'gamberoni',
      'shrimp',
      'prawns',
      'prawn',
      'scampi',
      'granchio',
      'crab',
      'aragosta',
      'lobster',
      'astice',
      'crostacei',
      'mazzancolle',
    ],
  },
  {
    id: 'molluscs',
    keywords: [
      'cozze',
      'mussels',
      'vongole',
      'clams',
      'calamari',
      'squid',
      'polpo',
      'octopus',
      'seppie',
      'cuttlefish',
      'ostriche',
      'oysters',
      'capesante',
      'scallops',
      'oyster sauce',
    ],
  },
  {
    id: 'peanuts',
    keywords: [
      'arachidi',
      'arachide',
      'peanut',
      'peanuts',
      'burro di arachidi',
      'peanut butter',
      'olio di arachidi',
    ],
  },
  {
    id: 'tree_nuts',
    keywords: [
      'mandorle',
      'mandorla',
      'almond',
      'almonds',
      'noci',
      'noce',
      'walnut',
      'walnuts',
      'nocciole',
      'nocciola',
      'hazelnut',
      'hazelnuts',
      'pistacchi',
      'pistacchio',
      'pistachio',
      'pistachios',
      'anacardi',
      'cashew',
      'cashews',
      'pinoli',
      'pine nuts',
      'pecan',
      'macadamia',
      'castagne',
      'chestnut',
      'pesto alla genovese',
    ],
    safeExclusions: ['noce moscata', 'nutmeg', 'noce di cocco', 'coconut'],
  },
  {
    id: 'soy',
    keywords: [
      'soia',
      'soy',
      'soya',
      'tofu',
      'edamame',
      'miso',
      'tempeh',
      'tamari',
      'teriyaki',
      'lecitina di soia',
    ],
  },
  {
    id: 'celery',
    keywords: ['sedano', 'celery', 'celeriac', 'brodo vegetale'],
  },
  {
    id: 'mustard',
    keywords: ['senape', 'mustard', 'dijon'],
  },
  {
    id: 'sesame',
    keywords: ['sesamo', 'sesame', 'tahini', 'tahina', 'hummus', 'gomasio'],
  },
  {
    id: 'sulphites',
    keywords: ['vino bianco', 'vino rosso', 'white wine', 'red wine', 'aceto di vino', 'solfiti', 'sulphites'],
  },
  {
    id: 'lupin',
    keywords: ['lupini', 'lupino', 'lupin'],
  },
];

function normalizeIngredient(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsKeyword(normalized: string, keyword: string): boolean {
  const cleanKey = normalizeIngredient(keyword);
  if (!cleanKey) return false;
  const escaped = cleanKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i');
  return regex.test(normalized);
}

export function detectAllergensInIngredient(
  ingredientText: string
): CatalogAllergenId[] {
  const normalized = normalizeIngredient(ingredientText);
  if (!normalized) return [];

  const matched: CatalogAllergenId[] = [];

  for (const rule of ALLERGEN_RULES) {
    const isExcluded = rule.safeExclusions?.some((excl) =>
      normalized.includes(normalizeIngredient(excl))
    );
    if (isExcluded) continue;

    const hit = rule.keywords.some((kw) => containsKeyword(normalized, kw));
    if (hit) {
      matched.push(rule.id);
    }
  }

  return matched;
}

export function detectAllergensInIngredientsList(
  ingredients: string[]
): CatalogAllergenId[] {
  const set = new Set<CatalogAllergenId>();
  for (const ing of ingredients) {
    for (const id of detectAllergensInIngredient(ing)) {
      set.add(id);
    }
  }
  return Array.from(set);
}
