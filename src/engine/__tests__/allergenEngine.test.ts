import { describe, expect, it } from 'vitest';

import { translateOffTag } from '@/engine/allergenDictionary';
import {
    evaluateProductForFamily,
    evaluateProductForProfile,
    type AnalyzableProductInput,
} from '@/engine/allergenEngine';
import { type FamilyProfile, type ProfileAllergen } from '@/types/profile';

function makeProduct(
  overrides: Partial<AnalyzableProductInput> = {}
): AnalyzableProductInput {
  return {
    ingredientsTextIt: 'Acqua, riso, sale.',
    ingredientsTextEn: null,
    ingredientsTextFallback: null,
    allergensTags: [],
    tracesTags: [],
    hasIngredientsData: true,
    ...overrides,
  };
}

function makeProfile(
  name: string,
  allergens: Partial<ProfileAllergen>[]
): FamilyProfile {
  const now = '2026-12-17T00:00:00.000Z';
  return {
    id: `prof_${name.toLowerCase()}`,
    name,
    avatarColor: '#3B5BDB',
    createdAt: now,
    updatedAt: now,
    allergens: allergens.map((item, idx) => ({
      id: `alg_${idx}`,
      catalogId: item.catalogId ?? null,
      customName: item.customName ?? null,
      severity: item.severity ?? 'allergy',
      avoidTraces: item.avoidTraces ?? false,
    })),
  };
}

describe('allergenEngine — regole di sicurezza e sinonimi', () => {
  it('non produce MAI verde se gli ingredienti mancano o sono incompleti', () => {
    const product = makeProduct({
      ingredientsTextIt: null,
      ingredientsTextEn: null,
      ingredientsTextFallback: null,
      hasIngredientsData: false,
    });
    const profile = makeProfile('Marco', [{ catalogId: 'milk' }]);

    const res = evaluateProductForProfile(product, profile, 'it');
    expect(res.verdict).toBe('warning');
    expect(res.dataIncomplete).toBe(true);
  });

  it('segnala ROSSO anche senza testo ingredienti se un tag Open Food Facts conferma allergene', () => {
    const product = makeProduct({
      ingredientsTextIt: null,
      hasIngredientsData: false,
      allergensTags: ['en:peanuts'],
    });
    const profile = makeProfile('Sofia', [
      { catalogId: 'peanuts', severity: 'severe', avoidTraces: true },
    ]);

    const res = evaluateProductForProfile(product, profile, 'it');
    expect(res.verdict).toBe('danger');
    expect(res.matches[0]?.source).toBe('allergen_tag');
  });

  it('non produce verde con ingredienti segnaposto come "N/A"', () => {
    const product = makeProduct({
      ingredientsTextIt: 'N/A',
      hasIngredientsData: true,
    });
    const profile = makeProfile('Luca', []);

    const res = evaluateProductForProfile(product, profile, 'it');
    expect(res.verdict).toBe('warning');
    expect(res.dataIncomplete).toBe(true);
  });

  it('riconosce sinonimi e derivati del latte (caseina, siero di latte, whey) in IT e EN', () => {
    const itProduct = makeProduct({
      ingredientsTextIt:
        'Zucchero, grasso vegetale, siero di latte in polvere, caseinato di sodio.',
    });
    const enProduct = makeProduct({
      ingredientsTextIt: null,
      ingredientsTextEn: 'Sugar, cocoa, whey powder, milkfat.',
    });
    const milkProfile = makeProfile('Anna', [{ catalogId: 'milk' }]);

    const resIt = evaluateProductForProfile(itProduct, milkProfile, 'it');
    expect(resIt.verdict).toBe('danger');
    expect(resIt.matches[0]?.matchedTerm).toContain('siero di latte');

    const resEn = evaluateProductForProfile(enProduct, milkProfile, 'en');
    expect(resEn.verdict).toBe('danger');
    expect(resEn.matches[0]?.matchedTerm).toContain('whey');
  });

  it('non confonde burro di cacao o latte di cocco con il latte vaccino', () => {
    const darkChocolate = makeProduct({
      ingredientsTextIt:
        'Pasta di cacao, zucchero, burro di cacao, latte di cocco in polvere, vaniglia.',
    });
    const milkProfile = makeProfile('Anna', [{ catalogId: 'milk' }]);

    const res = evaluateProductForProfile(darkChocolate, milkProfile, 'it');
    expect(res.verdict).toBe('safe');
    expect(res.matches).toHaveLength(0);
  });

  it('distingue allergia alle proteine del latte vs intolleranza al lattosio su prodotti senza lattosio', () => {
    const lactoseFreeMilk = makeProduct({
      ingredientsTextIt: 'Latte parzialmente scremato senza lattosio.',
      allergensTags: ['en:milk'],
    });
    const milkAllergy = makeProfile('Chiara', [
      { catalogId: 'milk', severity: 'allergy' },
    ]);
    const lactoseIntolerant = makeProfile('Paolo', [
      { catalogId: 'lactose', severity: 'intolerance' },
    ]);

    expect(
      evaluateProductForProfile(lactoseFreeMilk, milkAllergy, 'it').verdict
    ).toBe('danger');
    expect(
      evaluateProductForProfile(lactoseFreeMilk, lactoseIntolerant, 'it')
        .verdict
    ).toBe('safe');
  });

  it('riconosce glutine da cereali derivati (farro, semola) ma esclude grano saraceno', () => {
    const farroPasta = makeProduct({
      ingredientsTextIt: 'Semola integrale di farro, acqua.',
    });
    const buckwheatPasta = makeProduct({
      ingredientsTextIt: 'Farina di grano saraceno 100%, acqua. Senza glutine.',
    });
    const glutenProfile = makeProfile('Giulia', [{ catalogId: 'gluten' }]);

    expect(
      evaluateProductForProfile(farroPasta, glutenProfile, 'it').verdict
    ).toBe('danger');
    expect(
      evaluateProductForProfile(buckwheatPasta, glutenProfile, 'it').verdict
    ).toBe('safe');
  });

  it('riconosce codici E dei solfiti (E220-E228)', () => {
    const wineVinegar = makeProduct({
      ingredientsTextIt: 'Aceto di vino rosso, antiossidante: E224.',
    });
    const sulphitesProfile = makeProfile('Marco', [
      { catalogId: 'sulphites', severity: 'intolerance' },
    ]);

    const res = evaluateProductForProfile(wineVinegar, sulphitesProfile, 'it');
    expect(res.verdict).toBe('danger');
    expect(res.matches[0]?.matchedTerm).toBe('e224');
  });

  it('gestisce le tracce nel testo e nei tag rispettando avoidTraces', () => {
    const cookies = makeProduct({
      ingredientsTextIt:
        'Farina di riso, zucchero, olio di girasole. Può contenere tracce di arachidi e semi di sesamo.',
      tracesTags: ['en:peanuts', 'en:sesame-seeds'],
    });

    const strictProfile = makeProfile('Elena', [
      { catalogId: 'peanuts', severity: 'allergy', avoidTraces: true },
    ]);
    const relaxedProfile = makeProfile('Davide', [
      { catalogId: 'peanuts', severity: 'intolerance', avoidTraces: false },
    ]);

    const strictRes = evaluateProductForProfile(cookies, strictProfile, 'it');
    expect(strictRes.verdict).toBe('warning');
    expect(strictRes.matches[0]?.source).toBe('trace_text');

    const relaxedRes = evaluateProductForProfile(cookies, relaxedProfile, 'it');
    expect(relaxedRes.verdict).toBe('safe');
  });

  it('non genera falsi positivi da sottostringhe (es. "nuova" non attiva "uova", "noce moscata" non attiva frutta a guscio)', () => {
    const sauce = makeProduct({
      ingredientsTextIt:
        'Nuova ricetta: pomodoro, cipolla, olio extravergine, noce moscata, basilico.',
    });
    const profile = makeProfile('Sara', [
      { catalogId: 'eggs' },
      { catalogId: 'tree_nuts' },
    ]);

    const res = evaluateProductForProfile(sauce, profile, 'it');
    expect(res.verdict).toBe('safe');
  });

  it('rileva allergeni personalizzati inseriti dall’utente (con accenti/maiuscole)', () => {
    const yogurt = makeProduct({
      ingredientsTextIt: 'Acqua, purea di fragole (15%), zucchero, amido di mais.',
    });
    const profile = makeProfile('Leo', [
      { customName: 'Fragole', severity: 'allergy' },
    ]);

    const res = evaluateProductForProfile(yogurt, profile, 'it');
    expect(res.verdict).toBe('danger');
    expect(res.matches[0]?.allergenLabel).toBe('Fragole');
  });

  it('valuta correttamente Nutella B-ready su una famiglia di 3 persone', () => {
    const nutellaBReady = makeProduct({
      ingredientsTextIt:
        'Crema alle _nocciole_ e al cacao 81,5% (zucchero, olio di palma, _nocciole_ 13%, _latte_ scremato in polvere 8,7%, cacao magro 7,4%, emulsionanti: lecitine (_soia_), vanillina), cialda di wafer 16% (farina di _frumento_, lievito di birra, estratto di malto d’_orzo_ in polvere, sale, _latte_ scremato in polvere, emulsionanti: lecitine (_soia_), proteine del _frumento_, proteine del _latte_).',
      allergensTags: ['en:gluten', 'en:milk', 'en:nuts', 'en:soybeans'],
      tracesTags: ['en:sesame-seeds'],
    });

    const family = [
      makeProfile('Mamma', [{ catalogId: 'milk', severity: 'allergy' }]),
      makeProfile('Papà', [
        { catalogId: 'sesame', severity: 'allergy', avoidTraces: true },
      ]),
      makeProfile('Figlio', [{ catalogId: 'peanuts', severity: 'allergy' }]),
    ];

    const familyRes = evaluateProductForFamily(nutellaBReady, family, 'it');
    expect(familyRes.overallVerdict).toBe('danger');
    expect(familyRes.counts).toEqual({ danger: 1, warning: 1, safe: 1 });
    expect(familyRes.profiles[0]?.verdict).toBe('danger');
    expect(familyRes.profiles[1]?.verdict).toBe('warning');
    expect(familyRes.profiles[2]?.verdict).toBe('safe');
  });

  it('traduce correttamente i tag Open Food Facts in italiano e inglese', () => {
    expect(translateOffTag('en:nuts', 'it')).toBe('Frutta a guscio');
    expect(translateOffTag('en:soybeans', 'it')).toBe('Soia');
    expect(translateOffTag('en:milk', 'it')).toBe('Latte (proteine del latte)');
    expect(translateOffTag('en:nuts', 'en')).toBe('Tree nuts');
  });

  it('segnala GIALLO su latte delattosato (Zymil) se Lattosio ha gravità grave o evita tracce', () => {
    const zymil = makeProduct({
      ingredientsTextIt:
        'Latte (1% di materia grassa) UHT a lunga conservazione senza lattosio',
      allergensTags: ['en:milk'],
    });
    const strictLactose = makeProfile('Marco', [
      { catalogId: 'lactose', severity: 'severe', avoidTraces: true },
    ]);

    const res = evaluateProductForProfile(zymil, strictLactose, 'it');
    expect(res.verdict).toBe('warning');
    expect(res.matches[0]?.source).toBe('lactose_free_residual');
  });
});
