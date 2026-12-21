import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import {
    type Recipe,
    type RecipeCategory,
    type RecipeDifficulty,
    type RecipeIngredient,
    type RecipeSubstitution,
} from '@/data/recipesCatalog';
import { getSupabaseClient } from '@/services/shoppingSyncService';
import { type CatalogAllergenId } from '@/types/profile';
import {
    detectAllergensInIngredient,
    detectAllergensInIngredientsList,
} from '@/utils/recipeAllergenAnalyzer';

export type RecipeSourceType = 'supabase' | 'online' | 'imported';

export interface UnifiedRecipe extends Recipe {
  sourceType: RecipeSourceType;
  imageUrl?: string | null;
  sourceUrl?: string | null;
  sourceName?: string | null;
}

interface SupabaseRecipeRow {
  id: string;
  category: string;
  prep_minutes: number;
  servings: number;
  difficulty: string;
  icon: string;
  accent_color: string;
  title_it: string;
  title_en: string;
  subtitle_it: string;
  subtitle_en: string;
  image_url: string | null;
  allergens: string[] | null;
  traces: string[] | null;
  ingredients: RecipeIngredient[] | null;
  steps_it: string[] | null;
  steps_en: string[] | null;
  substitutions: RecipeSubstitution[] | null;
}

const CLOUD_RECIPES_CACHE_KEY = '@oktoeat/supabase_recipes_v1';
const IMPORTED_RECIPES_KEY = '@oktoeat/imported_recipes_v1';

const runtimeRecipesCache = new Map<string, UnifiedRecipe>();

export function registerRecipesInCache(items: UnifiedRecipe[]): void {
  for (const item of items) {
    runtimeRecipesCache.set(item.id, item);
  }
}

export function getCachedUnifiedRecipe(id: string): UnifiedRecipe | undefined {
  return runtimeRecipesCache.get(id);
}

// --- 1. CATALOGO ITALIANO SU SUPABASE (con cache offline) ---

function mapSupabaseRow(row: SupabaseRecipeRow): UnifiedRecipe {
  const validCategories: RecipeCategory[] = [
    'breakfast',
    'first',
    'second',
    'quick',
    'dessert',
  ];
  const category: RecipeCategory = validCategories.includes(
    row.category as RecipeCategory
  )
    ? (row.category as RecipeCategory)
    : 'quick';

  const difficulty: RecipeDifficulty =
    row.difficulty === 'medium' ? 'medium' : 'easy';

  return {
    id: row.id,
    sourceType: 'supabase',
    category,
    prepMinutes: row.prep_minutes || 20,
    servings: row.servings || 2,
    difficulty,
    icon: (row.icon || 'restaurant-outline') as React.ComponentProps<
      typeof Ionicons
    >['name'],
    accentColor: row.accent_color || '#3B5BDB',
    title: { it: row.title_it, en: row.title_en || row.title_it },
    subtitle: { it: row.subtitle_it, en: row.subtitle_en || row.subtitle_it },
    imageUrl: row.image_url ?? null,
    sourceUrl: null,
    sourceName: 'OkToEat Cloud',
    allergens: (row.allergens ?? []) as CatalogAllergenId[],
    traces: (row.traces ?? []) as CatalogAllergenId[],
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    steps: {
      it: Array.isArray(row.steps_it) ? row.steps_it : [],
      en: Array.isArray(row.steps_en) ? row.steps_en : [],
    },
    substitutions: Array.isArray(row.substitutions) ? row.substitutions : [],
  };
}

export async function loadCachedCloudRecipes(): Promise<UnifiedRecipe[]> {
  try {
    const raw = await AsyncStorage.getItem(CLOUD_RECIPES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UnifiedRecipe[];
    if (!Array.isArray(parsed)) return [];
    registerRecipesInCache(parsed);
    return parsed;
  } catch {
    return [];
  }
}

export async function loadCloudRecipes(): Promise<UnifiedRecipe[]> {
  const client = getSupabaseClient();
  if (!client) {
    return loadCachedCloudRecipes();
  }

  try {
    const { data, error } = await client
      .from('recipes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) {
      return loadCachedCloudRecipes();
    }

    const mapped = (data as SupabaseRecipeRow[]).map(mapSupabaseRow);
    registerRecipesInCache(mapped);
    AsyncStorage.setItem(CLOUD_RECIPES_CACHE_KEY, JSON.stringify(mapped)).catch(
      () => {}
    );
    return mapped;
  } catch {
    return loadCachedCloudRecipes();
  }
}

// --- 2. RICETTARIO PERSONALE / IMPORTATE DA LINK ---

export async function loadImportedRecipes(): Promise<UnifiedRecipe[]> {
  try {
    const raw = await AsyncStorage.getItem(IMPORTED_RECIPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UnifiedRecipe[];
    if (!Array.isArray(parsed)) return [];
    registerRecipesInCache(parsed);
    return parsed;
  } catch {
    return [];
  }
}

export async function saveImportedRecipe(
  recipe: UnifiedRecipe
): Promise<UnifiedRecipe[]> {
  const current = await loadImportedRecipes();
  const next = [recipe, ...current.filter((item) => item.id !== recipe.id)];
  await AsyncStorage.setItem(IMPORTED_RECIPES_KEY, JSON.stringify(next));
  registerRecipesInCache(next);
  return next;
}

export async function deleteImportedRecipe(
  recipeId: string
): Promise<UnifiedRecipe[]> {
  const current = await loadImportedRecipes();
  const next = current.filter((item) => item.id !== recipeId);
  await AsyncStorage.setItem(IMPORTED_RECIPES_KEY, JSON.stringify(next));
  runtimeRecipesCache.delete(recipeId);
  return next;
}

function splitIngredientLine(line: string): { name: string; quantity: string } {
  const clean = line.trim();
  const parenMatch = clean.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    return { name: parenMatch[1].trim(), quantity: parenMatch[2].trim() };
  }
  const leadingQty = clean.match(
    /^(\d+(?:[.,/]\d+)?\s*(?:g|gr|kg|ml|l|cl|dl|cucchiai|cucchiaini|tbsp|tsp|cup|cups|oz|lb|pz|fette|spicchi)?)\s+(.+)$/i
  );
  if (leadingQty) {
    return { name: leadingQty[2].trim(), quantity: leadingQty[1].trim() };
  }
  return { name: clean, quantity: 'q.b.' };
}

export function buildImportedUnifiedRecipe(input: {
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  prepMinutes?: number;
  servings?: number;
  ingredients: string[];
  steps: string[];
  sourceUrl?: string | null;
  sourceName?: string | null;
}): UnifiedRecipe {
  const structuredIngredients: RecipeIngredient[] = input.ingredients
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const { name, quantity } = splitIngredientLine(line);
      const allergenIds = detectAllergensInIngredient(line);
      return {
        name: { it: name, en: name },
        quantity: { it: quantity, en: quantity },
        allergenIds: allergenIds.length > 0 ? allergenIds : undefined,
      };
    });

  const allergens = detectAllergensInIngredientsList(input.ingredients);
  const steps =
    input.steps.length > 0
      ? input.steps
      : ['Segui i passaggi della ricetta originale.'];

  const subtitle =
    input.subtitle?.trim() ||
    (input.sourceName
      ? `Importata da ${input.sourceName}`
      : 'Ricetta salvata nel tuo ricettario');

  return {
    id: `imp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    sourceType: 'imported',
    category: 'quick',
    prepMinutes:
      input.prepMinutes && input.prepMinutes > 0 ? input.prepMinutes : 25,
    servings: input.servings && input.servings > 0 ? input.servings : 2,
    difficulty: 'easy',
    icon: 'bookmark-outline',
    accentColor: '#3B5BDB',
    title: { it: input.title.trim(), en: input.title.trim() },
    subtitle: { it: subtitle, en: subtitle },
    imageUrl: input.imageUrl ?? null,
    sourceUrl: input.sourceUrl ?? null,
    sourceName: input.sourceName ?? null,
    allergens,
    traces: [],
    ingredients: structuredIngredients,
    steps: { it: steps, en: steps },
  };
}

function getImportApiEndpoint(): string {
  if (Platform.OS === 'web') {
    return '/api/import-recipe';
  }
  const baseUrl = (process.env.EXPO_PUBLIC_APP_URL || '').replace(/\/+$/, '');
  return baseUrl ? `${baseUrl}/api/import-recipe` : '';
}

export async function importRecipeFromUrl(url: string): Promise<UnifiedRecipe> {
  const endpoint = getImportApiEndpoint();
  if (!endpoint) {
    throw new Error(
      'Configura EXPO_PUBLIC_APP_URL (il tuo link Vercel) nel file .env per importare da link anche su mobile.'
    );
  }

  const response = await fetch(
    `${endpoint}?url=${encodeURIComponent(url.trim())}`
  );
  const payload = (await response.json()) as {
    error?: string;
    title?: string;
    subtitle?: string;
    imageUrl?: string | null;
    prepMinutes?: number;
    servings?: number;
    ingredients?: string[];
    steps?: string[];
    sourceUrl?: string;
    sourceName?: string;
  };

  if (!response.ok || !payload.title || !payload.ingredients) {
    throw new Error(
      payload.error || 'Non è stato possibile leggere la ricetta da questo link.'
    );
  }

  const recipe = buildImportedUnifiedRecipe({
    title: payload.title,
    subtitle: payload.subtitle,
    imageUrl: payload.imageUrl,
    prepMinutes: payload.prepMinutes,
    servings: payload.servings,
    ingredients: payload.ingredients,
    steps: payload.steps ?? [],
    sourceUrl: payload.sourceUrl ?? url.trim(),
    sourceName: payload.sourceName ?? null,
  });

  await saveImportedRecipe(recipe);
  return recipe;
}

// --- 3. ESPLORA ONLINE (TheMealDB — 300+ ricette con foto HD) ---

interface MealDbRawMeal {
  idMeal: string;
  strMeal: string;
  strCategory?: string | null;
  strArea?: string | null;
  strInstructions?: string | null;
  strMealThumb?: string | null;
  strSource?: string | null;
  [key: string]: string | null | undefined;
}

export interface OnlineMealCategory {
  id: string;
  labelIt: string;
  labelEn: string;
}

export const ONLINE_EXPLORE_CATEGORIES: OnlineMealCategory[] = [
  { id: 'Pasta', labelIt: 'Pasta', labelEn: 'Pasta' },
  { id: 'Chicken', labelIt: 'Pollo', labelEn: 'Chicken' },
  { id: 'Seafood', labelIt: 'Pesce', labelEn: 'Seafood' },
  { id: 'Vegetarian', labelIt: 'Vegetariane', labelEn: 'Vegetarian' },
  { id: 'Vegan', labelIt: 'Vegane', labelEn: 'Vegan' },
  { id: 'Breakfast', labelIt: 'Colazione', labelEn: 'Breakfast' },
  { id: 'Dessert', labelIt: 'Dolci', labelEn: 'Desserts' },
];

function mapMealDbCategory(raw?: string | null): RecipeCategory {
  const c = (raw || '').toLowerCase();
  if (c === 'breakfast') return 'breakfast';
  if (c === 'dessert') return 'dessert';
  if (c === 'pasta') return 'first';
  if (c === 'starter' || c === 'side') return 'quick';
  return 'second';
}

function convertMealDbToUnified(meal: MealDbRawMeal): UnifiedRecipe {
  const rawLines: string[] = [];
  const ingredients: RecipeIngredient[] = [];

  for (let i = 1; i <= 20; i += 1) {
    const ing = meal[`strIngredient${i}`]?.trim();
    const measure = meal[`strMeasure${i}`]?.trim() || 'q.b.';
    if (!ing) continue;
    const combined = `${measure} ${ing}`.trim();
    rawLines.push(combined);
    const allergenIds = detectAllergensInIngredient(ing);
    ingredients.push({
      name: { it: ing, en: ing },
      quantity: { it: measure, en: measure },
      allergenIds: allergenIds.length > 0 ? allergenIds : undefined,
    });
  }

  const rawSteps = (meal.strInstructions || '')
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 6);

  const areaPrefix = meal.strArea ? `${meal.strArea} · ` : '';
  const catLabel = meal.strCategory || 'World';
  const allergens = detectAllergensInIngredientsList(rawLines);

  return {
    id: `mealdb_${meal.idMeal}`,
    sourceType: 'online',
    category: mapMealDbCategory(meal.strCategory),
    prepMinutes: 30,
    servings: 2,
    difficulty: 'easy',
    icon: 'globe-outline',
    accentColor: '#1098AD',
    title: { it: meal.strMeal, en: meal.strMeal },
    subtitle: {
      it: `${areaPrefix}${catLabel} · Analisi allergeni automatica`,
      en: `${areaPrefix}${catLabel} · Automatic allergen check`,
    },
    imageUrl: meal.strMealThumb ?? null,
    sourceUrl: meal.strSource ?? null,
    sourceName: 'TheMealDB',
    allergens,
    traces: [],
    ingredients,
    steps: {
      it:
        rawSteps.length > 0
          ? rawSteps
          : ['Segui la preparazione classica degli ingredienti elencati.'],
      en:
        rawSteps.length > 0
          ? rawSteps
          : ['Prepare and combine the listed ingredients.'],
    },
  };
}

export async function searchOnlineRecipes(
  query: string
): Promise<UnifiedRecipe[]> {
  const trimmed = query.trim();
  const url = trimmed
    ? `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(trimmed)}`
    : 'https://www.themealdb.com/api/json/v1/1/search.php?s=a';

  const response = await fetch(url);
  if (!response.ok) return [];
  const data = (await response.json()) as { meals: MealDbRawMeal[] | null };
  const mapped = (data.meals ?? []).slice(0, 24).map(convertMealDbToUnified);
  registerRecipesInCache(mapped);
  return mapped;
}

export async function browseOnlineCategory(
  category: string
): Promise<UnifiedRecipe[]> {
  const listRes = await fetch(
    `https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(category)}`
  );
  if (!listRes.ok) return [];
  const listData = (await listRes.json()) as {
    meals: { idMeal: string; strMeal: string; strMealThumb?: string }[] | null;
  };
  const topIds = (listData.meals ?? []).slice(0, 12).map((m) => m.idMeal);

  const detailed = await Promise.all(
    topIds.map(async (idMeal) => {
      const cached = runtimeRecipesCache.get(`mealdb_${idMeal}`);
      if (cached) return cached;
      try {
        const res = await fetch(
          `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(idMeal)}`
        );
        if (!res.ok) return null;
        const json = (await res.json()) as { meals: MealDbRawMeal[] | null };
        const meal = json.meals?.[0];
        return meal ? convertMealDbToUnified(meal) : null;
      } catch {
        return null;
      }
    })
  );

  const valid = detailed.filter((item): item is UnifiedRecipe => item !== null);
  registerRecipesInCache(valid);
  return valid;
}

export async function resolveUnifiedRecipeById(
  id: string
): Promise<UnifiedRecipe | null> {
  const cached = getCachedUnifiedRecipe(id);
  if (cached) return cached;

  if (id.startsWith('imp_')) {
    const imported = await loadImportedRecipes();
    return imported.find((item) => item.id === id) ?? null;
  }

  if (id.startsWith('mealdb_')) {
    const mealId = id.replace('mealdb_', '');
    try {
      const res = await fetch(
        `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(mealId)}`
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { meals: MealDbRawMeal[] | null };
      const meal = json.meals?.[0];
      if (!meal) return null;
      const unified = convertMealDbToUnified(meal);
      registerRecipesInCache([unified]);
      return unified;
    } catch {
      return null;
    }
  }

  const cloud = await loadCloudRecipes();
  return cloud.find((item) => item.id === id) ?? null;
}
