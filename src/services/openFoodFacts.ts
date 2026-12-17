import { getCachedProduct, saveCachedProduct } from '@/db/database';
import { type Language } from '@/i18n/translations';
import { type Product, type ProductLookupResult } from '@/types/product';

const OFF_API_BASE = 'https://world.openfoodfacts.org/api/v2/product';
const OFF_USER_AGENT = 'OkToEat/1.0 (React Native; Expo; Portfolio App)';
const REQUEST_TIMEOUT_MS = 10_000;
const CACHE_FRESH_MS = 7 * 24 * 60 * 60 * 1000; // 7 giorni

const OFF_FIELDS = [
  'code',
  'product_name',
  'product_name_it',
  'product_name_en',
  'brands',
  'quantity',
  'image_front_small_url',
  'image_url',
  'ingredients_text',
  'ingredients_text_it',
  'ingredients_text_en',
  'allergens_tags',
  'traces_tags',
  'ingredients_tags',
  'categories_tags',
].join(',');

const ITALIAN_INGREDIENT_MARKERS = [
  'zucchero',
  'farina',
  'frumento',
  'olio',
  'latte',
  'sale',
  'acqua',
  'lievito',
  'nocciole',
  'burro',
  'uova',
  'estratto',
  'polvere',
  'emulsionanti',
  'lecitine',
  'soia',
  'cacao',
  'senza',
  'grasso',
  'grassa',
  'scremato',
  'intero',
  'proteine',
  'aromi',
  'amido',
  'lattosio',
  'ingredienti',
] as const;

const ENGLISH_INGREDIENT_MARKERS = [
  'sugar',
  'flour',
  'wheat',
  'oil',
  'milk',
  'salt',
  'water',
  'yeast',
  'hazelnuts',
  'butter',
  'eggs',
  'extract',
  'powder',
  'emulsifier',
  'emulsifiers',
  'lecithin',
  'lecithins',
  'soy',
  'soya',
  'cocoa',
  'skimmed',
  'whole',
  'fat',
  'protein',
  'proteins',
  'flavouring',
  'flavoring',
  'starch',
  'lactose',
  'ingredients',
] as const;

interface OffApiProduct {
  code?: string;
  product_name?: string;
  product_name_it?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
  image_url?: string;
  ingredients_text?: string;
  ingredients_text_it?: string;
  ingredients_text_en?: string;
  allergens_tags?: string[];
  traces_tags?: string[];
  ingredients_tags?: string[];
  categories_tags?: string[];
}

interface OffApiResponse {
  status?: number;
  product?: OffApiProduct;
}

export type LabelLanguage = 'it' | 'en' | 'other';

export interface IngredientsDisplayInfo {
  text: string | null;
  labelLanguage: LabelLanguage | null;
}

export function sanitizeBarcode(raw: string): string {
  return raw.replace(/\D/g, '').trim();
}

export function isValidBarcode(barcode: string): boolean {
  return /^\d{8,14}$/.test(barcode);
}

function cleanText(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0);
}

function isCacheFresh(fetchedAt: string): boolean {
  const timestamp = Date.parse(fetchedAt);
  if (Number.isNaN(timestamp)) return false;
  return Date.now() - timestamp < CACHE_FRESH_MS;
}

function mapOffProduct(barcode: string, raw: OffApiProduct): Product {
  const name =
    cleanText(raw.product_name_it) ??
    cleanText(raw.product_name) ??
    cleanText(raw.product_name_en) ??
    barcode;

  const ingredientsTextIt = cleanText(raw.ingredients_text_it);
  const ingredientsTextEn = cleanText(raw.ingredients_text_en);
  const ingredientsTextFallback = cleanText(raw.ingredients_text);

  const hasIngredientsData = Boolean(
    ingredientsTextIt || ingredientsTextEn || ingredientsTextFallback
  );

  return {
    barcode,
    name,
    brand: cleanText(raw.brands),
    imageUrl: cleanText(raw.image_front_small_url) ?? cleanText(raw.image_url),
    quantity: cleanText(raw.quantity),
    ingredientsTextIt,
    ingredientsTextEn,
    ingredientsTextFallback,
    allergensTags: cleanTags(raw.allergens_tags),
    tracesTags: cleanTags(raw.traces_tags),
    ingredientsTags: cleanTags(raw.ingredients_tags),
    categoriesTags: cleanTags(raw.categories_tags),
    hasIngredientsData,
    fetchedAt: new Date().toISOString(),
    source: 'openfoodfacts',
  };
}

export function detectIngredientsLanguage(
  text: string,
  fallback: LabelLanguage
): LabelLanguage {
  const words = new Set(
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length > 0)
  );

  let itScore = 0;
  for (const marker of ITALIAN_INGREDIENT_MARKERS) {
    if (words.has(marker)) itScore += 1;
  }

  let enScore = 0;
  for (const marker of ENGLISH_INGREDIENT_MARKERS) {
    if (words.has(marker)) enScore += 1;
  }

  if (itScore >= 1 && enScore === 0) return 'it';
  if (enScore >= 1 && itScore === 0) return 'en';
  if (itScore >= 2 && itScore > enScore) return 'it';
  if (enScore >= 2 && enScore > itScore) return 'en';

  return fallback;
}

export function getPreferredIngredientsInfo(
  product: Product,
  language: Language
): IngredientsDisplayInfo {
  const orderedCandidates: { text: string | null; fieldLang: LabelLanguage }[] =
    language === 'it'
      ? [
          { text: product.ingredientsTextIt, fieldLang: 'it' },
          { text: product.ingredientsTextFallback, fieldLang: 'other' },
          { text: product.ingredientsTextEn, fieldLang: 'en' },
        ]
      : [
          { text: product.ingredientsTextEn, fieldLang: 'en' },
          { text: product.ingredientsTextIt, fieldLang: 'it' },
          { text: product.ingredientsTextFallback, fieldLang: 'other' },
        ];

  const available = orderedCandidates
    .filter((c): c is { text: string; fieldLang: LabelLanguage } =>
      Boolean(c.text && c.text.trim().length > 0)
    )
    .map((c) => ({
      text: c.text,
      labelLanguage: detectIngredientsLanguage(c.text, c.fieldLang),
    }));

  if (available.length === 0) {
    return { text: null, labelLanguage: null };
  }

  const exactMatch = available.find((item) => item.labelLanguage === language);
  return exactMatch ?? available[0];
}

export function getPreferredIngredientsText(
  product: Product,
  language: Language
): string | null {
  return getPreferredIngredientsInfo(product, language).text;
}

export function formatOffTag(tag: string): string {
  const withoutLang = tag.includes(':') ? tag.split(':').slice(1).join(':') : tag;
  return withoutLang.replace(/-/g, ' ');
}

export async function lookupProductByBarcode(
  rawBarcode: string,
  options?: { forceRefresh?: boolean }
): Promise<ProductLookupResult> {
  const barcode = sanitizeBarcode(rawBarcode);

  if (!isValidBarcode(barcode)) {
    return { status: 'invalid_barcode', barcode };
  }

  const forceRefresh = options?.forceRefresh ?? false;
  const cached = await getCachedProduct(barcode);

  if (cached && !forceRefresh && isCacheFresh(cached.fetchedAt)) {
    return {
      status: 'found',
      product: cached,
      offlineFallback: false,
    };
  }

  const controller = new AbortController();
  const timeoutId: ReturnType<typeof setTimeout> = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS
  );

  try {
    const url = `${OFF_API_BASE}/${encodeURIComponent(barcode)}.json?fields=${encodeURIComponent(OFF_FIELDS)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': OFF_USER_AGENT,
      },
      signal: controller.signal,
    });

    if (response.status === 404) {
      return { status: 'not_found', barcode };
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as OffApiResponse;

    if (data.status !== 1 || !data.product) {
      return { status: 'not_found', barcode };
    }

    const product = mapOffProduct(barcode, data.product);
    await saveCachedProduct(product);

    return {
      status: 'found',
      product,
      offlineFallback: false,
    };
  } catch (error) {
    if (cached) {
      return {
        status: 'found',
        product: cached,
        offlineFallback: true,
      };
    }

    const message =
      error instanceof Error ? error.message : 'Unknown network error';
    return {
      status: 'network_error',
      barcode,
      message,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
