import { evaluateProductForFamily } from '@/engine/allergenEngine';
import { type Language } from '@/i18n/translations';
import {
    mapOffProduct,
    OFF_FIELDS,
    OFF_SEARCH_BASE,
    OFF_USER_AGENT,
    type OffApiProduct,
} from '@/services/openFoodFactsMapper';
import {
    type AlternativesSearchResult,
    type Product,
} from '@/types/product';
import { type FamilyProfile } from '@/types/profile';

const SEARCH_TIMEOUT_MS = 12_000;
const MAX_ALTERNATIVES = 6;

const TOO_GENERIC_CATEGORIES = new Set([
  'en:plant-based-foods-and-beverages',
  'en:plant-based-foods',
  'en:beverages',
  'en:snacks',
  'en:sweet-snacks',
  'en:salty-snacks',
  'en:dairies',
  'en:groceries',
  'en:meals',
  'en:desserts',
]);

const MARKETING_ONLY_SEGMENT =
  /^(senza\s+.+|privo\s+di\s+.+|free\s+from\s+.+|da\s+agricoltura\s+biologica|organic|biologico|bio|100%\s+italiano|prodotto\s+in\s+italia|made\s+in\s+italy)$/i;

const COMPOSITE_PRODUCT_WORDS =
  /\b(frollini|biscotti|biscuits|cookies|merendine|wafer|wafers|torta|cake|brioche|croissant|crackers|patatine|chips|barretta|barrette|snack|cioccolatini|caramelle|gocce\s+di\s+cioccolato|chocolate\s+chips)\b/i;

interface OffSearchResponse {
  products?: OffApiProduct[];
}

function normalizeSimple(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildQueryString(params: Record<string, string>): string {
  return Object.entries(params)
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
    )
    .join('&');
}

function extractCategorySlug(categoryTag: string): string {
  const trimmed = categoryTag.trim().toLowerCase();
  if (trimmed.includes(':')) {
    return trimmed.split(':').slice(1).join(':');
  }
  return trimmed;
}

export function selectSearchCategories(categoriesTags: string[]): string[] {
  const cleaned = categoriesTags
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0);

  if (cleaned.length === 0) return [];

  const reversed = [...cleaned].reverse();
  const specific = reversed.filter((tag) => !TOO_GENERIC_CATEGORIES.has(tag));

  const picked: string[] = [];
  for (const tag of specific) {
    if (!picked.includes(tag)) {
      picked.push(tag);
    }
    if (picked.length === 3) break;
  }

  if (picked.length === 0) {
    picked.push(reversed[0]);
  }

  return picked;
}

/**
 * Verifica che il campo ingredienti di un candidato alternativo sia una vera lista
 * strutturata e non un titolo/descrizione copiato per errore su Open Food Facts
 * (es. "Frollini con gocce di cioccolato").
 */
export function hasReliableIngredientsList(product: Product): boolean {
  if (!product.hasIngredientsData) return false;

  const texts = [
    product.ingredientsTextIt,
    product.ingredientsTextEn,
    product.ingredientsTextFallback,
  ]
    .map((t) => t?.trim() ?? '')
    .filter((t) => t.length > 0);

  if (texts.length === 0) return false;

  const normName = normalizeSimple(product.name);
  const parsedEnTags = product.ingredientsTags.filter(
    (tag) =>
      tag.startsWith('en:') &&
      tag !== 'en:unknown' &&
      tag !== 'en:unspecified'
  );

  return texts.some((raw) => {
    const normRaw = normalizeSimple(raw);
    if (normRaw.length < 10) return false;

    // Scarta se il campo ingredienti ripete il nome del prodotto
    if (
      normName.length >= 4 &&
      (normRaw === normName || normName.includes(normRaw))
    ) {
      return false;
    }

    const segments = raw
      .split(/[,;]+/)
      .map((part) => normalizeSimple(part))
      .filter(
        (part) => part.length >= 2 && !MARKETING_ONLY_SEGMENT.test(part)
      );

    // 1. Vera lista con almeno 2 ingredienti distinti
    if (segments.length >= 2) {
      if (
        segments.length === 2 &&
        COMPOSITE_PRODUCT_WORDS.test(segments[0]) &&
        !raw.includes('(') &&
        parsedEnTags.length < 2
      ) {
        return false;
      }
      return true;
    }

    // 2. Prodotto mono-ingrediente dichiarato (es. "100% fiocchi di avena")
    // ma mai prodotti composti come frollini, biscotti o gocce di cioccolato
    if (
      /\b100\s*%/.test(normRaw) &&
      parsedEnTags.length >= 1 &&
      !COMPOSITE_PRODUCT_WORDS.test(normRaw)
    ) {
      return true;
    }

    return false;
  });
}

export function filterSafeAlternatives(
  candidates: Product[],
  currentBarcode: string,
  profiles: FamilyProfile[],
  language: Language,
  limit: number = MAX_ALTERNATIVES
): Product[] {
  const seen = new Set<string>([currentBarcode]);
  const safeList: Product[] = [];

  for (const candidate of candidates) {
    if (seen.has(candidate.barcode)) continue;
    seen.add(candidate.barcode);

    if (!hasReliableIngredientsList(candidate)) continue;

    const evaluation = evaluateProductForFamily(candidate, profiles, language);
    if (evaluation.overallVerdict === 'safe' && !evaluation.dataIncomplete) {
      safeList.push(candidate);
      if (safeList.length >= limit) break;
    }
  }

  return safeList;
}

async function fetchJsonProducts(url: string): Promise<Product[]> {
  const controller = new AbortController();
  const timeoutId: ReturnType<typeof setTimeout> = setTimeout(
    () => controller.abort(),
    SEARCH_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': OFF_USER_AGENT,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as OffSearchResponse;
    const rawProducts = Array.isArray(data.products) ? data.products : [];

    return rawProducts
      .filter((item) => Boolean(item.code && item.code.trim().length >= 8))
      .map((item) => mapOffProduct(item.code!.trim(), item));
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Timeout');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildEndpointUrlsForCategory(categoryTag: string): string[] {
  const slug = extractCategorySlug(categoryTag);
  const baseQuery = buildQueryString({
    page_size: '24',
    fields: OFF_FIELDS,
  });

  const searchQuery = buildQueryString({
    categories_tags: categoryTag,
    page_size: '24',
    fields: OFF_FIELDS,
  });

  return [
    `https://it.openfoodfacts.org/category/${encodeURIComponent(slug)}.json?${baseQuery}`,
    `https://world.openfoodfacts.org/category/${encodeURIComponent(slug)}.json?${baseQuery}`,
    `${OFF_SEARCH_BASE}?${searchQuery}`,
  ];
}

export async function findSafeAlternatives(
  product: Product,
  profiles: FamilyProfile[],
  language: Language
): Promise<AlternativesSearchResult> {
  const categories = selectSearchCategories(product.categoriesTags);

  if (categories.length === 0) {
    return {
      status: 'no_category',
      alternatives: [],
      searchedCategory: null,
      errorDetail: null,
    };
  }

  let lastCategory = categories[0];
  let anyRequestSucceeded = false;
  let lastError: string | null = null;

  for (const category of categories) {
    lastCategory = category;
    const urls = buildEndpointUrlsForCategory(category);

    for (const url of urls) {
      try {
        const candidates = await fetchJsonProducts(url);
        anyRequestSucceeded = true;

        const safeMatches = filterSafeAlternatives(
          candidates,
          product.barcode,
          profiles,
          language
        );

        if (safeMatches.length > 0) {
          return {
            status: 'ready',
            alternatives: safeMatches,
            searchedCategory: category,
            errorDetail: null,
          };
        }
      } catch (error) {
        lastError =
          error instanceof Error ? error.message : 'Network error';
      }
    }
  }

  if (anyRequestSucceeded) {
    return {
      status: 'ready',
      alternatives: [],
      searchedCategory: lastCategory,
      errorDetail: null,
    };
  }

  return {
    status: 'network_error',
    alternatives: [],
    searchedCategory: lastCategory,
    errorDetail: lastError,
  };
}
