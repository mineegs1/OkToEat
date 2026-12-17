import * as SQLite from 'expo-sqlite';

import { GDPR_POLICY_VERSION } from '@/data/allergensCatalog';
import { type Product, type ProductDataSource } from '@/types/product';
import {
  type AllergenSeverity,
  type CatalogAllergenId,
  type FamilyProfile,
  type GdprConsent,
  type ProfileAllergen,
} from '@/types/profile';
import {
  type ScanHistoryEntry,
  type ShoppingItem,
} from '@/types/shopping';

const DB_NAME = 'oktoeat.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

interface ProfileRow {
  id: string;
  name: string;
  avatar_color: string;
  avatar_uri: string | null;
  created_at: string;
  updated_at: string;
}

interface AllergenRow {
  id: string;
  profile_id: string;
  catalog_id: string | null;
  custom_name: string | null;
  severity: string;
  avoid_traces: number;
}

interface ConsentRow {
  accepted: number;
  accepted_at: string | null;
  policy_version: string;
}

interface CachedProductRow {
  barcode: string;
  payload_json: string;
  fetched_at: string;
}

interface CountRow {
  total: number;
}

interface TableColumnRow {
  name: string;
}

interface HistoryRow {
  barcode: string;
  scanned_at: string;
}

interface FavoriteRow {
  barcode: string;
}

interface ShoppingItemRow {
  id: string;
  name: string;
  barcode: string | null;
  checked: number;
  updated_at: string;
}

interface SyncSettingRow {
  family_code: string | null;
}

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS gdpr_consent (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          accepted INTEGER NOT NULL DEFAULT 0,
          accepted_at TEXT,
          policy_version TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS family_profiles (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          avatar_color TEXT NOT NULL,
          avatar_uri TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS profile_allergens (
          id TEXT PRIMARY KEY NOT NULL,
          profile_id TEXT NOT NULL,
          catalog_id TEXT,
          custom_name TEXT,
          severity TEXT NOT NULL,
          avoid_traces INTEGER NOT NULL DEFAULT 0,
          FOREIGN KEY (profile_id) REFERENCES family_profiles(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS cached_products (
          barcode TEXT PRIMARY KEY NOT NULL,
          payload_json TEXT NOT NULL,
          fetched_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS scan_history (
          barcode TEXT PRIMARY KEY NOT NULL,
          scanned_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS favorite_products (
          barcode TEXT PRIMARY KEY NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS shopping_items (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          barcode TEXT,
          checked INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sync_settings (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          family_code TEXT
        );
      `);

      // Migrazione automatica sicura per database già creati nelle fasi precedenti
      const profileCols = await db.getAllAsync<TableColumnRow>(
        'PRAGMA table_info(family_profiles)'
      );
      if (!profileCols.some((col) => col.name === 'avatar_uri')) {
        await db.execAsync(
          'ALTER TABLE family_profiles ADD COLUMN avatar_uri TEXT'
        );
      }

      return db;
    })();
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  await getDb();
}

export async function getGdprConsent(): Promise<GdprConsent> {
  const db = await getDb();
  const row = await db.getFirstAsync<ConsentRow>(
    'SELECT accepted, accepted_at, policy_version FROM gdpr_consent WHERE id = 1'
  );

  if (!row) {
    return {
      accepted: false,
      acceptedAt: null,
      policyVersion: GDPR_POLICY_VERSION,
    };
  }

  return {
    accepted: row.accepted === 1,
    acceptedAt: row.accepted_at,
    policyVersion: row.policy_version,
  };
}

export async function saveGdprConsent(
  policyVersion: string = GDPR_POLICY_VERSION
): Promise<GdprConsent> {
  const db = await getDb();
  const acceptedAt = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO gdpr_consent (id, accepted, accepted_at, policy_version)
     VALUES (1, 1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       accepted = excluded.accepted,
       accepted_at = excluded.accepted_at,
       policy_version = excluded.policy_version`,
    [acceptedAt, policyVersion]
  );

  return {
    accepted: true,
    acceptedAt,
    policyVersion,
  };
}

export async function getAllProfiles(): Promise<FamilyProfile[]> {
  const db = await getDb();
  const profileRows = await db.getAllAsync<ProfileRow>(
    'SELECT id, name, avatar_color, avatar_uri, created_at, updated_at FROM family_profiles ORDER BY created_at ASC'
  );
  const allergenRows = await db.getAllAsync<AllergenRow>(
    'SELECT id, profile_id, catalog_id, custom_name, severity, avoid_traces FROM profile_allergens'
  );

  const allergensByProfile = new Map<string, ProfileAllergen[]>();
  for (const row of allergenRows) {
    const list = allergensByProfile.get(row.profile_id) ?? [];
    list.push({
      id: row.id,
      catalogId: (row.catalog_id as CatalogAllergenId | null) ?? null,
      customName: row.custom_name,
      severity: row.severity as AllergenSeverity,
      avoidTraces: row.avoid_traces === 1,
    });
    allergensByProfile.set(row.profile_id, list);
  }

  return profileRows.map((row) => ({
    id: row.id,
    name: row.name,
    avatarColor: row.avatar_color,
    avatarUri: row.avatar_uri ?? null,
    allergens: allergensByProfile.get(row.id) ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function upsertProfile(profile: FamilyProfile): Promise<void> {
  const db = await getDb();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO family_profiles (id, name, avatar_color, avatar_uri, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         avatar_color = excluded.avatar_color,
         avatar_uri = excluded.avatar_uri,
         updated_at = excluded.updated_at`,
      [
        profile.id,
        profile.name,
        profile.avatarColor,
        profile.avatarUri ?? null,
        profile.createdAt,
        profile.updatedAt,
      ]
    );

    await db.runAsync('DELETE FROM profile_allergens WHERE profile_id = ?', [
      profile.id,
    ]);

    for (const allergen of profile.allergens) {
      await db.runAsync(
        `INSERT INTO profile_allergens (id, profile_id, catalog_id, custom_name, severity, avoid_traces)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          allergen.id,
          profile.id,
          allergen.catalogId,
          allergen.customName,
          allergen.severity,
          allergen.avoidTraces ? 1 : 0,
        ]
      );
    }
  });
}

export async function deleteProfile(profileId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM family_profiles WHERE id = ?', [profileId]);
}

function hydrateCachedRow(row: CachedProductRow): Product | null {
  try {
    const parsed = JSON.parse(row.payload_json) as Product;
    const restoredSource: ProductDataSource =
      parsed.source === 'ocr_manual' ? 'ocr_manual' : 'cache';

    return {
      ...parsed,
      fetchedAt: row.fetched_at,
      source: restoredSource,
    };
  } catch {
    return null;
  }
}

export async function getCachedProduct(
  barcode: string
): Promise<Product | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<CachedProductRow>(
    'SELECT barcode, payload_json, fetched_at FROM cached_products WHERE barcode = ?',
    [barcode]
  );

  if (!row) return null;
  return hydrateCachedRow(row);
}

export async function getAllCachedProducts(): Promise<Product[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CachedProductRow>(
    'SELECT barcode, payload_json, fetched_at FROM cached_products ORDER BY fetched_at DESC'
  );

  const products: Product[] = [];
  for (const row of rows) {
    const hydrated = hydrateCachedRow(row);
    if (hydrated) products.push(hydrated);
  }
  return products;
}

export async function saveCachedProduct(product: Product): Promise<void> {
  const db = await getDb();
  const persistedSource: ProductDataSource =
    product.source === 'ocr_manual' ? 'ocr_manual' : 'cache';

  const toStore: Product = {
    ...product,
    source: persistedSource,
  };

  await db.runAsync(
    `INSERT INTO cached_products (barcode, payload_json, fetched_at)
     VALUES (?, ?, ?)
     ON CONFLICT(barcode) DO UPDATE SET
       payload_json = excluded.payload_json,
       fetched_at = excluded.fetched_at`,
    [product.barcode, JSON.stringify(toStore), product.fetchedAt]
  );
}

export async function deleteCachedProduct(barcode: string): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM cached_products WHERE barcode = ?', [
      barcode,
    ]);
    await db.runAsync('DELETE FROM scan_history WHERE barcode = ?', [barcode]);
    await db.runAsync('DELETE FROM favorite_products WHERE barcode = ?', [
      barcode,
    ]);
  });
}

export async function getCachedProductsCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<CountRow>(
    'SELECT COUNT(*) AS total FROM cached_products'
  );
  return row?.total ?? 0;
}

// --- Cronologia scansioni ---

export async function recordScanHistory(barcode: string): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO scan_history (barcode, scanned_at)
     VALUES (?, ?)
     ON CONFLICT(barcode) DO UPDATE SET
       scanned_at = excluded.scanned_at`,
    [barcode, now]
  );
}

export async function getScanHistory(
  limit: number = 50
): Promise<ScanHistoryEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<HistoryRow>(
    'SELECT barcode, scanned_at FROM scan_history ORDER BY scanned_at DESC LIMIT ?',
    [limit]
  );
  return rows.map((row) => ({
    barcode: row.barcode,
    scannedAt: row.scanned_at,
  }));
}

// --- Preferiti ---

export async function isProductFavorite(barcode: string): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<FavoriteRow>(
    'SELECT barcode FROM favorite_products WHERE barcode = ?',
    [barcode]
  );
  return Boolean(row);
}

export async function getFavoriteBarcodes(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<FavoriteRow>(
    'SELECT barcode FROM favorite_products ORDER BY created_at DESC'
  );
  return rows.map((row) => row.barcode);
}

export async function toggleProductFavorite(barcode: string): Promise<boolean> {
  const db = await getDb();
  const existing = await db.getFirstAsync<FavoriteRow>(
    'SELECT barcode FROM favorite_products WHERE barcode = ?',
    [barcode]
  );

  if (existing) {
    await db.runAsync('DELETE FROM favorite_products WHERE barcode = ?', [
      barcode,
    ]);
    return false;
  }

  await db.runAsync(
    'INSERT INTO favorite_products (barcode, created_at) VALUES (?, ?)',
    [barcode, new Date().toISOString()]
  );
  return true;
}

// --- Lista della spesa ---

export async function getShoppingItems(): Promise<ShoppingItem[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ShoppingItemRow>(
    'SELECT id, name, barcode, checked, updated_at FROM shopping_items ORDER BY checked ASC, updated_at DESC'
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    barcode: row.barcode,
    checked: row.checked === 1,
    updatedAt: row.updated_at,
  }));
}

export async function upsertShoppingItem(item: ShoppingItem): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO shopping_items (id, name, barcode, checked, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       barcode = excluded.barcode,
       checked = excluded.checked,
       updated_at = excluded.updated_at`,
    [
      item.id,
      item.name,
      item.barcode,
      item.checked ? 1 : 0,
      item.updatedAt,
    ]
  );
}

export async function upsertShoppingItemsBatch(
  items: ShoppingItem[]
): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO shopping_items (id, name, barcode, checked, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           barcode = excluded.barcode,
           checked = excluded.checked,
           updated_at = excluded.updated_at`,
        [
          item.id,
          item.name,
          item.barcode,
          item.checked ? 1 : 0,
          item.updatedAt,
        ]
      );
    }
  });
}

export async function deleteShoppingItem(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM shopping_items WHERE id = ?', [id]);
}

export async function clearCheckedShoppingItems(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM shopping_items WHERE checked = 1');
}

// --- Impostazioni sincronizzazione famiglia (solo lista spesa) ---

export async function getSyncFamilyCode(): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<SyncSettingRow>(
    'SELECT family_code FROM sync_settings WHERE id = 1'
  );
  return row?.family_code ?? null;
}

export async function saveSyncFamilyCode(
  familyCode: string | null
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO sync_settings (id, family_code)
     VALUES (1, ?)
     ON CONFLICT(id) DO UPDATE SET
       family_code = excluded.family_code`,
    [familyCode]
  );
}

export async function deleteAllUserData(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM profile_allergens');
    await db.runAsync('DELETE FROM family_profiles');
    await db.runAsync('DELETE FROM gdpr_consent');
    await db.runAsync('DELETE FROM cached_products');
    await db.runAsync('DELETE FROM scan_history');
    await db.runAsync('DELETE FROM favorite_products');
    await db.runAsync('DELETE FROM shopping_items');
    await db.runAsync('DELETE FROM sync_settings');
  });
}
