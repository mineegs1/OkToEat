import { describe, expect, it } from 'vitest';

import {
    generateFamilyCode,
    isValidFamilyCode,
    mergeShoppingItems,
    normalizeFamilyCode,
} from '@/services/shoppingSyncService';
import { type ShoppingItem } from '@/types/shopping';

describe('shoppingSyncService — codici famiglia e merge offline/cloud', () => {
  it('genera e valida correttamente i codici famiglia OKTO-XXXX', () => {
    const code = generateFamilyCode();
    expect(isValidFamilyCode(code)).toBe(true);
    expect(normalizeFamilyCode(' okto-12ab ')).toBe('OKTO-12AB');
    expect(isValidFamilyCode('INVALID')).toBe(false);
  });

  it('unisce articoli locali e remoti tenendo sempre la modifica più recente', () => {
    const local: ShoppingItem[] = [
      {
        id: 'item_1',
        name: 'Latte d’avena',
        barcode: '8000000000001',
        checked: false,
        updatedAt: '2026-12-17T10:00:00.000Z',
      },
      {
        id: 'item_2',
        name: 'Mele',
        barcode: null,
        checked: false,
        updatedAt: '2026-12-17T10:05:00.000Z',
      },
    ];

    const remote: ShoppingItem[] = [
      {
        id: 'item_1',
        name: 'Latte d’avena',
        barcode: '8000000000001',
        checked: true,
        updatedAt: '2026-12-17T10:10:00.000Z', // più recente: deve vincere
      },
      {
        id: 'item_3',
        name: 'Pasta di riso',
        barcode: '8000000000003',
        checked: false,
        updatedAt: '2026-12-17T10:08:00.000Z',
      },
    ];

    const merged = mergeShoppingItems(local, remote);
    expect(merged).toHaveLength(3);
    // Gli articoli non spuntati vengono prima di quelli spuntati
    expect(merged[0]?.id).toBe('item_3');
    expect(merged[1]?.id).toBe('item_2');
    expect(merged[2]?.id).toBe('item_1');
    expect(merged[2]?.checked).toBe(true);
  });
});
