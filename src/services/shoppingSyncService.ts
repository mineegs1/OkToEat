import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { type ShoppingItem } from '@/types/shopping';

const TABLE_NAME = 'shared_shopping_items';

interface RemoteShoppingRow {
  id: string;
  family_code: string;
  name: string;
  barcode: string | null;
  checked: boolean;
  updated_at: string;
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.EXPO_PUBLIC_SUPABASE_URL!.trim(),
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}

export function normalizeFamilyCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .trim();
}

export function isValidFamilyCode(code: string): boolean {
  return /^OKTO-[A-Z0-9]{4,8}$/.test(normalizeFamilyCode(code));
}

export function generateFamilyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `OKTO-${suffix}`;
}

/**
 * Unisce lista locale e lista remota mantenendo la versione più recente
 * (Last-Write-Wins su updatedAt) per ogni articolo.
 */
export function mergeShoppingItems(
  localItems: ShoppingItem[],
  remoteItems: ShoppingItem[]
): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();

  for (const item of localItems) {
    map.set(item.id, item);
  }

  for (const remote of remoteItems) {
    const local = map.get(remote.id);
    if (!local) {
      map.set(remote.id, remote);
    } else {
      const localTs = Date.parse(local.updatedAt) || 0;
      const remoteTs = Date.parse(remote.updatedAt) || 0;
      if (remoteTs >= localTs) {
        map.set(remote.id, remote);
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    return (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0);
  });
}

export async function syncShoppingListWithSupabase(
  familyCode: string,
  localItems: ShoppingItem[]
): Promise<
  | { status: 'synced'; mergedItems: ShoppingItem[] }
  | { status: 'unconfigured' }
  | { status: 'error'; message: string }
> {
  const client = getSupabaseClient();
  if (!client) {
    return { status: 'unconfigured' };
  }

  const cleanCode = normalizeFamilyCode(familyCode);
  if (!isValidFamilyCode(cleanCode)) {
    return { status: 'error', message: 'Invalid family code' };
  }

  try {
    // 1. Scarica gli articoli remoti della famiglia
    const { data, error: fetchError } = await client
      .from(TABLE_NAME)
      .select('id, family_code, name, barcode, checked, updated_at')
      .eq('family_code', cleanCode);

    if (fetchError) {
      return { status: 'error', message: fetchError.message };
    }

    const remoteItems: ShoppingItem[] = ((data ?? []) as RemoteShoppingRow[]).map(
      (row) => ({
        id: row.id,
        name: row.name,
        barcode: row.barcode,
        checked: Boolean(row.checked),
        updatedAt: row.updated_at,
      })
    );

    // 2. Unisce locale + remoto
    const mergedItems = mergeShoppingItems(localItems, remoteItems);

    // 3. Invia gli aggiornamenti al cloud
    if (mergedItems.length > 0) {
      const payload: RemoteShoppingRow[] = mergedItems.map((item) => ({
        id: item.id,
        family_code: cleanCode,
        name: item.name,
        barcode: item.barcode,
        checked: item.checked,
        updated_at: item.updatedAt,
      }));

      const { error: upsertError } = await client
        .from(TABLE_NAME)
        .upsert(payload, { onConflict: 'id' });

      if (upsertError) {
        return { status: 'error', message: upsertError.message };
      }
    }

    return { status: 'synced', mergedItems };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Sync failed',
    };
  }
}

export async function deleteRemoteShoppingItem(
  familyCode: string,
  itemId: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const cleanCode = normalizeFamilyCode(familyCode);
  if (!isValidFamilyCode(cleanCode)) return;

  await client
    .from(TABLE_NAME)
    .delete()
    .eq('family_code', cleanCode)
    .eq('id', itemId);
}
