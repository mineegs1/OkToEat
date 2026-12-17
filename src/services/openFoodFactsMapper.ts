import { type Product } from '@/types/product';

export const OFF_API_BASE = 'https://world.openfoodfacts.org/api/v2/product';
export const OFF_SEARCH_BASE = 'https://world.openfoodfacts.org/api/v2/search';
export const OFF_USER_AGENT = 'OkToEat/1.0 (React Native; Expo; Portfolio App)';

export const OFF_FIELDS = [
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

export interface OffApiProduct {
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

export function mapOffProduct(barcode: string, raw: OffApiProduct): Product {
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
