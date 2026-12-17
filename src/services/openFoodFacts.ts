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

export function getPreferredIngredientsText(
  product: Product,
  language: Language
): string | null {
  if (language === 'it') {
    return (
      product.ingredientsTextIt ??
      product.ingredientsTextFallback ??
      product.ingredientsTextEn
    );
  }
  return (
    product.ingredientsTextEn ??
    product.ingredientsTextFallback ??
    product.ingredientsTextIt
  );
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
