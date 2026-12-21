import AsyncStorage from '@react-native-async-storage/async-storage';

const PHOTO_CACHE_KEY = '@oktoeat/recipe_photos_v1';

interface MealDbResponse {
  meals: { strMealThumb?: string | null }[] | null;
}

const RECIPE_PHOTO_QUERIES: Record<string, string[]> = {
  'risotto-zafferano': ['risotto', 'rice'],
  'bowl-quinoa-avocado': ['avocado', 'salad'],
  'salmone-limone-patate': ['baked salmon', 'salmon'],
  'pollo-curry-cocco': ['chicken curry', 'curry'],
  'pasta-pesto-zucchine': ['pesto', 'pasta'],
  'pancake-senza-lattosio': ['pancakes', 'pancake'],
  'porridge-avena-frutti': ['porridge', 'berry'],
  'frittata-zucchine-menta': ['frittata', 'omelette'],
  'polpette-lenticchie-rosse': ['lentil', 'falafel'],
  'torta-acqua-limone': ['lemon', 'cake'],
  'pasta-ceci-tradizione': ['chickpea', 'pasta'],
  'mousse-cioccolato-avocado': [
    'chocolate avocado',
    'chocolate mousse',
    'chocolate',
  ],
  'vellutata-zucca-patate': ['pumpkin soup', 'soup'],
  'pollo-limone-erbe': ['lemon chicken', 'chicken'],
  'riso-venere-verdure': ['fried rice', 'rice'],
};

const memoryCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string | null>>();
let storageHydrated = false;
let hydratePromise: Promise<void> | null = null;

async function hydrateCache(): Promise<void> {
  if (storageHydrated) return;
  if (!hydratePromise) {
    hydratePromise = AsyncStorage.getItem(PHOTO_CACHE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [key, url] of Object.entries(parsed)) {
          if (typeof url === 'string' && url.startsWith('http')) {
            memoryCache.set(key, url);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        storageHydrated = true;
      });
  }
  await hydratePromise;
}

async function persistCache(): Promise<void> {
  try {
    const payload: Record<string, string> = {};
    memoryCache.forEach((value, key) => {
      payload[key] = value;
    });
    await AsyncStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora errori di scrittura cache
  }
}

async function queryTheMealDb(term: string): Promise<string | null> {
  try {
    const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(term)}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as MealDbResponse;
    const thumb = data.meals?.find(
      (meal) =>
        typeof meal.strMealThumb === 'string' && meal.strMealThumb.length > 0
    )?.strMealThumb;
    return thumb ?? null;
  } catch {
    return null;
  }
}

export function getCachedRecipePhoto(recipeId: string): string | null {
  return memoryCache.get(recipeId) ?? null;
}

export async function fetchRecipePhoto(
  recipeId: string,
  fallbackSearchTerm?: string
): Promise<string | null> {
  await hydrateCache();

  const cached = memoryCache.get(recipeId);
  if (cached) return cached;

  const existingRequest = inFlightRequests.get(recipeId);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    const terms =
      RECIPE_PHOTO_QUERIES[recipeId] ??
      (fallbackSearchTerm ? [fallbackSearchTerm] : []);

    for (const term of terms) {
      const found = await queryTheMealDb(term);
      if (found) {
        memoryCache.set(recipeId, found);
        await persistCache();
        return found;
      }
    }
    return null;
  })().finally(() => {
    inFlightRequests.delete(recipeId);
  });

  inFlightRequests.set(recipeId, request);
  return request;
}

export function buildGialloZafferanoSearchUrl(italianTitle: string): string {
  const cleanQuery = italianTitle
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const encoded = encodeURIComponent(cleanQuery).replace(/%20/g, '+');
  return `https://www.giallozafferano.it/ricerca-ricette/${encoded}/`;
}
