export type AllergenSeverity = 'intolerance' | 'allergy' | 'severe';

export type CatalogAllergenId =
  | 'gluten'
  | 'crustaceans'
  | 'eggs'
  | 'fish'
  | 'peanuts'
  | 'soy'
  | 'milk'
  | 'tree_nuts'
  | 'celery'
  | 'mustard'
  | 'sesame'
  | 'sulphites'
  | 'lupin'
  | 'molluscs'
  | 'lactose';

export interface CatalogAllergen {
  id: CatalogAllergenId;
  category: 'eu14' | 'intolerance';
  labels: {
    it: string;
    en: string;
  };
  defaultSeverity: AllergenSeverity;
}

export interface ProfileAllergen {
  id: string;
  catalogId: CatalogAllergenId | null;
  customName: string | null;
  severity: AllergenSeverity;
  avoidTraces: boolean;
}

export interface FamilyProfile {
  id: string;
  name: string;
  avatarColor: string;
  avatarUri?: string | null;
  allergens: ProfileAllergen[];
  createdAt: string;
  updatedAt: string;
}

export interface GdprConsent {
  accepted: boolean;
  acceptedAt: string | null;
  policyVersion: string;
}
