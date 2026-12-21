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

// Le ricette curate ora vivono su Supabase (tabella public.recipes)
export const RECIPES_CATALOG: Recipe[] = [];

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
