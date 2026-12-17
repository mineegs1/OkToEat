import { describe, expect, it } from 'vitest';

import {
    buildQueryString,
    filterSafeAlternatives,
    hasReliableIngredientsList,
    selectSearchCategories,
} from '@/services/alternativesService';
import { extractIngredientsSection } from '@/services/ocrTextParser';
import { type Product } from '@/types/product';
import { type FamilyProfile } from '@/types/profile';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    barcode: '8000000000001',
    name: 'Prodotto Test',
    brand: 'Marca Test',
    imageUrl: null,
    quantity: null,
    ingredientsTextIt: 'Acqua, riso, sale.',
    ingredientsTextEn: null,
    ingredientsTextFallback: null,
    allergensTags: [],
    tracesTags: [],
    ingredientsTags: [],
    categoriesTags: ['en:snacks', 'en:biscuits'],
    hasIngredientsData: true,
    fetchedAt: '2026-12-17T00:00:00.000Z',
    source: 'openfoodfacts',
    ...overrides,
  };
}

function makeProfile(
  name: string = 'Marco',
  catalogId: 'milk' | 'gluten' = 'milk'
): FamilyProfile {
  return {
    id: `prof_${name.toLowerCase()}`,
    name,
    avatarColor: '#3B5BDB',
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
    allergens: [
      {
        id: `alg_${catalogId}`,
        catalogId,
        customName: null,
        severity: 'severe',
        avoidTraces: true,
      },
    ],
  };
}

describe('ocrTextParser — estrazione intelligente lista ingredienti', () => {
  it('rimuove titolo, tabella nutrizionale e conservazione ma isola gli ingredienti', () => {
    const noisyLabel = `
      BISCOTTI ARTIGIANALI AL CACAO
      Senza olio di palma · 250g
      Ingredienti: farina di fru-
      mento, zucchero, olio di girasole, cacao magro 5%.
      Valori nutrizionali per 100g: Energia 1900 kJ / 450 kcal, Grassi 16g.
      Conservare in luogo fresco e asciutto.
      Prodotto da Forno Srl, Via Roma 10.
    `;

    const parsed = extractIngredientsSection(noisyLabel);
    expect(parsed.wasTrimmed).toBe(true);
    expect(parsed.extractedText).toContain('farina di frumento');
    expect(parsed.extractedText).not.toContain('BISCOTTI ARTIGIANALI');
    expect(parsed.extractedText).not.toContain('Valori nutrizionali');
    expect(parsed.extractedText).not.toContain('Via Roma 10');
  });

  it('salva SEMPRE gli avvisi "Può contenere..." anche se appaiono dopo conservazione o tabella', () => {
    const labelWithLateTraces = `
      Ingredienti: farina di riso, zucchero, olio di girasole.
      Conservare in luogo fresco e asciutto.
      Può contenere tracce di latte e frutta a guscio.
      Raccolta differenziata: carta PAP 21.
    `;

    const parsed = extractIngredientsSection(labelWithLateTraces);
    expect(parsed.extractedText).toContain('farina di riso');
    expect(parsed.extractedText).toContain('Può contenere tracce di latte');
    expect(parsed.extractedText).not.toContain('PAP 21');
  });

  it('funziona anche con etichette in inglese (Ingredients / Nutrition Facts)', () => {
    const enLabel = `
      ORGANIC OAT BAR
      Ingredients: rolled oats, maple syrup, cocoa butter.
      Nutrition Facts per 100g: Energy 1800 kJ.
      May contain traces of peanuts.
    `;

    const parsed = extractIngredientsSection(enLabel);
    expect(parsed.wasTrimmed).toBe(true);
    expect(parsed.extractedText).toContain('rolled oats');
    expect(parsed.extractedText).toContain('May contain traces of peanuts');
    expect(parsed.extractedText).not.toContain('ORGANIC OAT BAR');
  });
});

describe('alternativesService — query sicura, qualità ingredienti e filtro famiglia', () => {
  it('costruisce query string corretta senza URLSearchParams', () => {
    const qs = buildQueryString({
      categories_tags: 'en:hazelnut-spreads',
      countries_tags_en: 'italy',
    });
    expect(qs).toBe(
      'categories_tags=en%3Ahazelnut-spreads&countries_tags_en=italy'
    );
  });

  it('seleziona prima le categorie specifiche ignorando quelle troppo generiche', () => {
    const picked = selectSearchCategories([
      'en:snacks',
      'en:sweet-snacks',
      'en:biscuits',
      'en:chocolate-biscuits',
    ]);
    expect(picked).toEqual(['en:chocolate-biscuits', 'en:biscuits']);
  });

  it('scarta candidati con campo ingredienti finto o descrittivo (es. "frollini con gocce di cioccolato")', () => {
    const fakeDescription = makeProduct({
      barcode: 'FAKE_DESC',
      name: 'Frollini con gocce di cioccolato',
      ingredientsTextIt: 'Frollini con gocce di cioccolato',
    });
    const fakeWithClaim = makeProduct({
      barcode: 'FAKE_CLAIM',
      name: 'Biscotti al cacao',
      ingredientsTextIt: 'Frollini con gocce di cioccolato, senza olio di palma',
    });
    const realList = makeProduct({
      barcode: 'REAL_LIST',
      name: 'Biscotti al riso',
      ingredientsTextIt: 'Farina di riso, zucchero, olio di girasole, sale.',
    });

    expect(hasReliableIngredientsList(fakeDescription)).toBe(false);
    expect(hasReliableIngredientsList(fakeWithClaim)).toBe(false);
    expect(hasReliableIngredientsList(realList)).toBe(true);
  });

  it('accetta prodotti mono-ingrediente 100% validati ma non prodotti composti senza lista', () => {
    const pureOats = makeProduct({
      name: 'Fiocchi d’avena',
      ingredientsTextIt: '100% fiocchi di avena integrale',
      ingredientsTags: ['en:oat-flakes'],
    });
    const fakeCookies = makeProduct({
      name: 'Gocciolotti',
      ingredientsTextIt: '100% biscotti con gocce di cioccolato',
      ingredientsTags: ['en:chocolate-chips'],
    });

    expect(hasReliableIngredientsList(pureOats)).toBe(true);
    expect(hasReliableIngredientsList(fakeCookies)).toBe(false);
  });

  it('tiene solo alternative con lista ingredienti affidabile e VERDI per TUTTI i profili familiari', () => {
    const family = [makeProfile('Marco', 'milk'), makeProfile('Sofia', 'gluten')];
    const candidates: Product[] = [
      makeProduct({ barcode: 'CURRENT', ingredientsTextIt: 'Farina di riso, acqua.' }),
      makeProduct({
        barcode: 'CONTAINS_MILK',
        ingredientsTextIt: 'Farina di riso, latte intero, zucchero.',
      }),
      makeProduct({
        barcode: 'CONTAINS_GLUTEN',
        ingredientsTextIt: 'Farina di frumento, zucchero, olio di girasole.',
      }),
      makeProduct({
        barcode: 'FAKE_DESC',
        name: 'Frollini gocce',
        ingredientsTextIt: 'Frollini con gocce di cioccolato',
      }),
      makeProduct({
        barcode: 'INCOMPLETE',
        ingredientsTextIt: null,
        hasIngredientsData: false,
      }),
      makeProduct({
        barcode: 'SAFE_FOR_ALL',
        name: 'Biscotti al riso',
        ingredientsTextIt: 'Farina di riso, zucchero, olio di girasole.',
      }),
    ];

    const safe = filterSafeAlternatives(candidates, 'CURRENT', family, 'it');
    expect(safe.map((p) => p.barcode)).toEqual(['SAFE_FOR_ALL']);
  });
});
