import { getAllergenDisplayName } from '@/data/allergensCatalog';
import {
    ALLERGEN_RULES,
    LACTOSE_FREE_CLAIMS,
    stripOffLangPrefix,
    TRACE_DECLARATION_MARKERS,
} from '@/engine/allergenDictionary';
import { type Language } from '@/i18n/translations';
import { type Product } from '@/types/product';
import {
    type AllergenSeverity,
    type CatalogAllergenId,
    type FamilyProfile,
    type ProfileAllergen,
} from '@/types/profile';

export type SafetyVerdict = 'danger' | 'warning' | 'safe';

export type MatchSource =
  | 'ingredient_text'
  | 'allergen_tag'
  | 'trace_text'
  | 'trace_tag'
  | 'lactose_free_residual'
  | 'missing_data';

export interface AllergenMatch {
  allergenId: string;
  catalogId: CatalogAllergenId | null;
  allergenLabel: string;
  severity: AllergenSeverity;
  level: 'danger' | 'warning';
  source: MatchSource;
  matchedTerm: string;
}

export interface ProfileEvaluation {
  profileId: string;
  profileName: string;
  avatarColor: string;
  verdict: SafetyVerdict;
  matches: AllergenMatch[];
  dataIncomplete: boolean;
}

export interface FamilyEvaluationResult {
  overallVerdict: SafetyVerdict;
  dataIncomplete: boolean;
  profiles: ProfileEvaluation[];
  counts: {
    danger: number;
    warning: number;
    safe: number;
  };
}

export interface AnalyzableProductInput {
  ingredientsTextIt: string | null;
  ingredientsTextEn: string | null;
  ingredientsTextFallback: string | null;
  allergensTags: string[];
  tracesTags: string[];
  hasIngredientsData: boolean;
}

const PLACEHOLDER_INGREDIENTS = new Set([
  'n a',
  'na',
  'none',
  'unknown',
  'sconosciuto',
  'nessuno',
  'non disponibile',
  'not available',
]);

export function normalizeForMatching(text: string): string {
  const noAccents = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const cleaned = noAccents
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length > 0 ? ` ${cleaned} ` : ' ';
}

function containsWholeTerm(paddedHaystack: string, normalizedTerm: string): boolean {
  const needle = normalizedTerm.trim();
  if (!needle) return false;
  return paddedHaystack.includes(` ${needle} `);
}

function maskPhrases(paddedText: string, phrases: readonly string[]): string {
  let result = paddedText;
  const sorted = [...phrases].sort((a, b) => b.length - a.length);
  for (const phrase of sorted) {
    const norm = normalizeForMatching(phrase).trim();
    if (!norm) continue;
    const target = ` ${norm} `;
    while (result.includes(target)) {
      result = result.replace(target, ' ');
    }
  }
  return result;
}

export function splitIngredientsAndTraces(rawText: string): {
  mainNormalized: string;
  traceNormalized: string;
} {
  const fullNormalized = normalizeForMatching(rawText);

  let earliestIndex = -1;
  for (const marker of TRACE_DECLARATION_MARKERS) {
    const needle = ` ${marker} `;
    const idx = fullNormalized.indexOf(needle);
    if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
      earliestIndex = idx;
    }
  }

  if (earliestIndex === -1) {
    return {
      mainNormalized: fullNormalized,
      traceNormalized: ' ',
    };
  }

  const mainPart = fullNormalized.slice(0, earliestIndex).trim();
  const tracePart = fullNormalized.slice(earliestIndex).trim();

  return {
    mainNormalized: mainPart ? ` ${mainPart} ` : ' ',
    traceNormalized: tracePart ? ` ${tracePart} ` : ' ',
  };
}

function hasUsableIngredientsText(texts: string[]): boolean {
  for (const text of texts) {
    const norm = normalizeForMatching(text).trim();
    if (norm.length >= 3 && !PLACEHOLDER_INGREDIENTS.has(norm)) {
      return true;
    }
  }
  return false;
}

function collectIngredientTexts(product: AnalyzableProductInput): string[] {
  const unique = new Set<string>();
  const candidates = [
    product.ingredientsTextIt,
    product.ingredientsTextEn,
    product.ingredientsTextFallback,
  ];
  for (const text of candidates) {
    const trimmed = text?.trim();
    if (trimmed) {
      unique.add(trimmed);
    }
  }
  return Array.from(unique);
}

function findLactoseFreeClaim(mainNormalized: string): string | null {
  for (const claim of LACTOSE_FREE_CLAIMS) {
    if (containsWholeTerm(mainNormalized, claim)) {
      return claim;
    }
  }
  return null;
}

function containsDairySource(
  mainNormalized: string,
  cleanAllergenTags: string[]
): boolean {
  const milkRule = ALLERGEN_RULES.milk;
  const maskedForMilk = maskPhrases(mainNormalized, milkRule.safeExclusions);

  for (const keyword of milkRule.keywords) {
    if (containsWholeTerm(maskedForMilk, keyword)) {
      return true;
    }
  }

  return cleanAllergenTags.some((tag) => milkRule.offTags.includes(tag));
}

function evaluateCatalogAllergen(
  allergen: ProfileAllergen,
  catalogId: CatalogAllergenId,
  mainNormalized: string,
  traceNormalized: string,
  cleanAllergenTags: string[],
  cleanTraceTags: string[],
  language: Language
): AllergenMatch | null {
  const rule = ALLERGEN_RULES[catalogId];
  const label = getAllergenDisplayName(allergen, language);

  const lactoseFreeClaim =
    catalogId === 'lactose' ? findLactoseFreeClaim(mainNormalized) : null;
  const isLactoseExempt = Boolean(lactoseFreeClaim);

  const maskedMain = maskPhrases(mainNormalized, rule.safeExclusions);
  const shouldCheckTraces =
    allergen.avoidTraces || allergen.severity === 'severe';

  // 1. Controllo negli ingredienti principali (ROSSO)
  if (!isLactoseExempt) {
    const sortedKeywords = [...rule.keywords].sort(
      (a, b) => b.length - a.length
    );
    for (const keyword of sortedKeywords) {
      if (containsWholeTerm(maskedMain, keyword)) {
        return {
          allergenId: allergen.id,
          catalogId,
          allergenLabel: label,
          severity: allergen.severity,
          level: 'danger',
          source: 'ingredient_text',
          matchedTerm: keyword,
        };
      }
    }
  } else {
    if (
      containsWholeTerm(maskedMain, 'lattosio') ||
      containsWholeTerm(maskedMain, 'lactose')
    ) {
      return {
        allergenId: allergen.id,
        catalogId,
        allergenLabel: label,
        severity: allergen.severity,
        level: 'danger',
        source: 'ingredient_text',
        matchedTerm: language === 'it' ? 'lattosio' : 'lactose',
      };
    }

    // Regola prudenziale: un latticino delattosato può contenere residui fino allo 0,1%.
    // Se il profilo evita le tracce o ha gravità grave, segnala GIALLO.
    if (
      shouldCheckTraces &&
      containsDairySource(mainNormalized, cleanAllergenTags)
    ) {
      return {
        allergenId: allergen.id,
        catalogId,
        allergenLabel: label,
        severity: allergen.severity,
        level: 'warning',
        source: 'lactose_free_residual',
        matchedTerm: lactoseFreeClaim ?? 'senza lattosio',
      };
    }
  }

  // 2. Controllo nei tag allergeni dichiarati da Open Food Facts (ROSSO)
  if (!isLactoseExempt) {
    for (const tag of cleanAllergenTags) {
      if (rule.offTags.includes(tag)) {
        return {
          allergenId: allergen.id,
          catalogId,
          allergenLabel: label,
          severity: allergen.severity,
          level: 'danger',
          source: 'allergen_tag',
          matchedTerm: tag,
        };
      }
    }
  }

  // 3. Controllo possibili tracce (GIALLO solo se il profilo evita le tracce o ha gravità grave)
  if (shouldCheckTraces) {
    const maskedTrace = maskPhrases(traceNormalized, rule.safeExclusions);
    const sortedKeywords = [...rule.keywords].sort(
      (a, b) => b.length - a.length
    );

    for (const keyword of sortedKeywords) {
      if (containsWholeTerm(maskedTrace, keyword)) {
        return {
          allergenId: allergen.id,
          catalogId,
          allergenLabel: label,
          severity: allergen.severity,
          level: 'warning',
          source: 'trace_text',
          matchedTerm: keyword,
        };
      }
    }

    for (const tag of cleanTraceTags) {
      if (rule.offTags.includes(tag)) {
        return {
          allergenId: allergen.id,
          catalogId,
          allergenLabel: label,
          severity: allergen.severity,
          level: 'warning',
          source: 'trace_tag',
          matchedTerm: tag,
        };
      }
    }
  }

  return null;
}

function evaluateCustomAllergen(
  allergen: ProfileAllergen,
  mainNormalized: string,
  traceNormalized: string,
  cleanAllergenTags: string[],
  cleanTraceTags: string[],
  language: Language
): AllergenMatch | null {
  const rawName = allergen.customName?.trim();
  if (!rawName) return null;

  const normalizedCustom = normalizeForMatching(rawName).trim();
  if (!normalizedCustom) return null;

  const label = getAllergenDisplayName(allergen, language);
  const negationMasks = [
    `senza ${normalizedCustom}`,
    `privo di ${normalizedCustom}`,
    `${normalizedCustom} free`,
    `free from ${normalizedCustom}`,
  ];
  const maskedMain = maskPhrases(mainNormalized, negationMasks);

  if (containsWholeTerm(maskedMain, normalizedCustom)) {
    return {
      allergenId: allergen.id,
      catalogId: null,
      allergenLabel: label,
      severity: allergen.severity,
      level: 'danger',
      source: 'ingredient_text',
      matchedTerm: rawName,
    };
  }

  for (const tag of cleanAllergenTags) {
    const normTag = normalizeForMatching(tag).trim();
    if (normTag === normalizedCustom) {
      return {
        allergenId: allergen.id,
        catalogId: null,
        allergenLabel: label,
        severity: allergen.severity,
        level: 'danger',
        source: 'allergen_tag',
        matchedTerm: rawName,
      };
    }
  }

  const shouldCheckTraces =
    allergen.avoidTraces || allergen.severity === 'severe';

  if (shouldCheckTraces) {
    if (containsWholeTerm(traceNormalized, normalizedCustom)) {
      return {
        allergenId: allergen.id,
        catalogId: null,
        allergenLabel: label,
        severity: allergen.severity,
        level: 'warning',
        source: 'trace_text',
        matchedTerm: rawName,
      };
    }

    for (const tag of cleanTraceTags) {
      const normTag = normalizeForMatching(tag).trim();
      if (normTag === normalizedCustom) {
        return {
          allergenId: allergen.id,
          catalogId: null,
          allergenLabel: label,
          severity: allergen.severity,
          level: 'warning',
          source: 'trace_tag',
          matchedTerm: rawName,
        };
      }
    }
  }

  return null;
}

export function evaluateProductForProfile(
  product: AnalyzableProductInput,
  profile: FamilyProfile,
  language: Language = 'it'
): ProfileEvaluation {
  const texts = collectIngredientTexts(product);
  const dataIncomplete =
    !product.hasIngredientsData || !hasUsableIngredientsText(texts);

  const mainChunks: string[] = [];
  const traceChunks: string[] = [];

  for (const text of texts) {
    const split = splitIngredientsAndTraces(text);
    if (split.mainNormalized.trim()) mainChunks.push(split.mainNormalized.trim());
    if (split.traceNormalized.trim()) traceChunks.push(split.traceNormalized.trim());
  }

  const mainNormalized =
    mainChunks.length > 0 ? ` ${mainChunks.join(' ')} ` : ' ';
  const traceNormalized =
    traceChunks.length > 0 ? ` ${traceChunks.join(' ')} ` : ' ';

  const cleanAllergenTags = product.allergensTags.map(stripOffLangPrefix);
  const cleanTraceTags = product.tracesTags.map(stripOffLangPrefix);

  const matches: AllergenMatch[] = [];

  for (const allergen of profile.allergens) {
    const match = allergen.catalogId
      ? evaluateCatalogAllergen(
          allergen,
          allergen.catalogId,
          mainNormalized,
          traceNormalized,
          cleanAllergenTags,
          cleanTraceTags,
          language
        )
      : evaluateCustomAllergen(
          allergen,
          mainNormalized,
          traceNormalized,
          cleanAllergenTags,
          cleanTraceTags,
          language
        );

    if (match) {
      matches.push(match);
    }
  }

  matches.sort((a, b) => {
    if (a.level === b.level) return 0;
    return a.level === 'danger' ? -1 : 1;
  });

  const hasDanger = matches.some((m) => m.level === 'danger');
  const hasWarning = matches.some((m) => m.level === 'warning');

  let verdict: SafetyVerdict;
  if (hasDanger) {
    verdict = 'danger';
  } else if (hasWarning || dataIncomplete) {
    verdict = 'warning';
  } else {
    verdict = 'safe';
  }

  return {
    profileId: profile.id,
    profileName: profile.name,
    avatarColor: profile.avatarColor,
    verdict,
    matches,
    dataIncomplete,
  };
}

export function evaluateProductForFamily(
  product: Product | AnalyzableProductInput,
  profiles: FamilyProfile[],
  language: Language = 'it'
): FamilyEvaluationResult {
  const texts = collectIngredientTexts(product);
  const dataIncomplete =
    !product.hasIngredientsData || !hasUsableIngredientsText(texts);

  const evaluated = profiles.map((profile) =>
    evaluateProductForProfile(product, profile, language)
  );

  const counts = {
    danger: evaluated.filter((p) => p.verdict === 'danger').length,
    warning: evaluated.filter((p) => p.verdict === 'warning').length,
    safe: evaluated.filter((p) => p.verdict === 'safe').length,
  };

  let overallVerdict: SafetyVerdict = 'safe';
  if (counts.danger > 0) {
    overallVerdict = 'danger';
  } else if (counts.warning > 0 || dataIncomplete) {
    overallVerdict = 'warning';
  }

  return {
    overallVerdict,
    dataIncomplete,
    profiles: evaluated,
    counts,
  };
}
