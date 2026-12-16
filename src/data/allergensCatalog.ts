import { type Language } from '@/i18n/translations';
import {
    type CatalogAllergen,
    type CatalogAllergenId,
    type ProfileAllergen,
} from '@/types/profile';

export const GDPR_POLICY_VERSION = '1.0';

export const AVATAR_COLORS = [
  '#3B5BDB', // Indaco
  '#0CA678', // Smeraldo
  '#F59F00', // Ambra
  '#E8590C', // Corallo
  '#AE3EC9', // Viola
  '#1098AD', // Ottanio
  '#D6336C', // Lampone
  '#495057', // Grafite
] as const;

export const ALLERGENS_CATALOG: CatalogAllergen[] = [
  {
    id: 'gluten',
    category: 'eu14',
    labels: { it: 'Glutine (cereali)', en: 'Gluten (cereals)' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'crustaceans',
    category: 'eu14',
    labels: { it: 'Crostacei', en: 'Crustaceans' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'eggs',
    category: 'eu14',
    labels: { it: 'Uova', en: 'Eggs' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'fish',
    category: 'eu14',
    labels: { it: 'Pesce', en: 'Fish' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'peanuts',
    category: 'eu14',
    labels: { it: 'Arachidi', en: 'Peanuts' },
    defaultSeverity: 'severe',
  },
  {
    id: 'soy',
    category: 'eu14',
    labels: { it: 'Soia', en: 'Soybeans' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'milk',
    category: 'eu14',
    labels: { it: 'Latte (proteine del latte)', en: 'Milk' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'tree_nuts',
    category: 'eu14',
    labels: { it: 'Frutta a guscio', en: 'Tree nuts' },
    defaultSeverity: 'severe',
  },
  {
    id: 'celery',
    category: 'eu14',
    labels: { it: 'Sedano', en: 'Celery' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'mustard',
    category: 'eu14',
    labels: { it: 'Senape', en: 'Mustard' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'sesame',
    category: 'eu14',
    labels: { it: 'Semi di sesamo', en: 'Sesame seeds' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'sulphites',
    category: 'eu14',
    labels: { it: 'Solfiti', en: 'Sulphites' },
    defaultSeverity: 'intolerance',
  },
  {
    id: 'lupin',
    category: 'eu14',
    labels: { it: 'Lupini', en: 'Lupin' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'molluscs',
    category: 'eu14',
    labels: { it: 'Molluschi', en: 'Molluscs' },
    defaultSeverity: 'allergy',
  },
  {
    id: 'lactose',
    category: 'intolerance',
    labels: { it: 'Lattosio', en: 'Lactose' },
    defaultSeverity: 'intolerance',
  },
];

const CATALOG_MAP = new Map<CatalogAllergenId, CatalogAllergen>(
  ALLERGENS_CATALOG.map((item) => [item.id, item])
);

export function getCatalogAllergen(id: CatalogAllergenId): CatalogAllergen | undefined {
  return CATALOG_MAP.get(id);
}

export function getAllergenDisplayName(
  allergen: Pick<ProfileAllergen, 'catalogId' | 'customName'>,
  language: Language
): string {
  if (allergen.catalogId) {
    const found = CATALOG_MAP.get(allergen.catalogId);
    if (found) {
      return found.labels[language];
    }
  }
  return allergen.customName?.trim() || '—';
}
