import { GDPR_POLICY_VERSION } from '@/data/allergensCatalog';
import { type Product, type ProductDataSource } from '@/types/product';
import { type FamilyProfile, type GdprConsent } from '@/types/profile';
import { type ScanHistoryEntry, type ShoppingItem } from '@/types/shopping';

const STORAGE_KEYS = {
  gdprConsent: '@oktoeat_web/gdpr_consent',
  profiles: '@oktoeat_web/family_profiles',
  cachedProducts: '@oktoeat_web/cached_products',
  scanHistory: '@oktoeat_web/scan_history',
  favorites: '@oktoeat_web/favorite_products',
  shoppingItems: '@oktoeat_web/shopping_items',
  syncFamilyCode: '@oktoeat_web/sync_family_code',
} as const;

interface FavoriteEntry {
  barcode: string;
  createdAt: string;
}

// Fallback in memoria se il browser blocca localStorage (es. navigazione privata restrittiva)
const memoryFallback = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Usa il fallback in memoria
  }
  return memoryFallback.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  memoryFallback.set(key, value);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignora errori di quota o storage disabilitato
  }
}

function removeRaw(key: string): void {
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignora
  }
}

function readJson<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  writeRaw(key, JSON.stringify(value));
}

function normalizeProductSource(product: Product): Product {
  const persistedSource: ProductDataSource =
    product.source === 'ocr_manual' ? 'ocr_manual' : 'cache';
  return {
    ...product,
    source: persistedSource,
  };
}

export async function initDatabase(): Promise<void> {
  // Nessuna inizializzazione nativa richiesta nel browser
}

export async function getGdprConsent(): Promise<GdprConsent> {
  return readJson<GdprConsent>(STORAGE_KEYS.gdprConsent, {
    accepted: false,
    acceptedAt: null,
    policyVersion: GDPR_POLICY_VERSION,
  });
}

export async function saveGdprConsent(
  policyVersion: string = GDPR_POLICY_VERSION
): Promise<GdprConsent> {
  const consent: GdprConsent = {
    accepted: true,
    acceptedAt: new Date().toISOString(),
    policyVersion,
  };
  writeJson(STORAGE_KEYS.gdprConsent, consent);
  return consent;
}

export async function getAllProfiles(): Promise<FamilyProfile[]> {
  const profiles = readJson<FamilyProfile[]>(STORAGE_KEYS.profiles, []);
  return [...profiles].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function upsertProfile(profile: FamilyProfile): Promise<void> {
  const profiles = readJson<FamilyProfile[]>(STORAGE_KEYS.profiles, []);
  const idx = profiles.findIndex((item) => item.id === profile.id);
  const nextProfile: FamilyProfile = {
    ...profile,
    avatarUri: profile.avatarUri ?? null,
  };

  if (idx >= 0) {
    profiles[idx] = nextProfile;
  } else {
    profiles.push(nextProfile);
  }
  writeJson(STORAGE_KEYS.profiles, profiles);
}

export async function deleteProfile(profileId: string): Promise<void> {
  const profiles = readJson<FamilyProfile[]>(STORAGE_KEYS.profiles, []);
  writeJson(
    STORAGE_KEYS.profiles,
    profiles.filter((item) => item.id !== profileId)
  );
}

export async function getCachedProduct(
  barcode: string
): Promise<Product | null> {
  const products = readJson<Product[]>(STORAGE_KEYS.cachedProducts, []);
  const found = products.find((item) => item.barcode === barcode);
  return found ? normalizeProductSource(found) : null;
}

export async function getAllCachedProducts(): Promise<Product[]> {
  const products = readJson<Product[]>(STORAGE_KEYS.cachedProducts, []);
  return products
    .map(normalizeProductSource)
    .sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt));
}

export async function saveCachedProduct(product: Product): Promise<void> {
  const products = readJson<Product[]>(STORAGE_KEYS.cachedProducts, []);
  const toStore = normalizeProductSource(product);
  const idx = products.findIndex((item) => item.barcode === toStore.barcode);

  if (idx >= 0) {
    products[idx] = toStore;
  } else {
    products.push(toStore);
  }
  writeJson(STORAGE_KEYS.cachedProducts, products);
}

export async function deleteCachedProduct(barcode: string): Promise<void> {
  const products = readJson<Product[]>(STORAGE_KEYS.cachedProducts, []);
  writeJson(
    STORAGE_KEYS.cachedProducts,
    products.filter((item) => item.barcode !== barcode)
  );

  const history = readJson<ScanHistoryEntry[]>(STORAGE_KEYS.scanHistory, []);
  writeJson(
    STORAGE_KEYS.scanHistory,
    history.filter((entry) => entry.barcode !== barcode)
  );

  const favorites = readJson<FavoriteEntry[]>(STORAGE_KEYS.favorites, []);
  writeJson(
    STORAGE_KEYS.favorites,
    favorites.filter((entry) => entry.barcode !== barcode)
  );
}

export async function getCachedProductsCount(): Promise<number> {
  const products = readJson<Product[]>(STORAGE_KEYS.cachedProducts, []);
  return products.length;
}

// --- Cronologia scansioni ---

export async function recordScanHistory(barcode: string): Promise<void> {
  const history = readJson<ScanHistoryEntry[]>(STORAGE_KEYS.scanHistory, []);
  const now = new Date().toISOString();
  const filtered = history.filter((entry) => entry.barcode !== barcode);
  filtered.unshift({ barcode, scannedAt: now });
  writeJson(STORAGE_KEYS.scanHistory, filtered);
}

export async function getScanHistory(
  limit: number = 50
): Promise<ScanHistoryEntry[]> {
  const history = readJson<ScanHistoryEntry[]>(STORAGE_KEYS.scanHistory, []);
  return [...history]
    .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt))
    .slice(0, limit);
}

// --- Preferiti ---

export async function isProductFavorite(barcode: string): Promise<boolean> {
  const favorites = readJson<FavoriteEntry[]>(STORAGE_KEYS.favorites, []);
  return favorites.some((entry) => entry.barcode === barcode);
}

export async function getFavoriteBarcodes(): Promise<string[]> {
  const favorites = readJson<FavoriteEntry[]>(STORAGE_KEYS.favorites, []);
  return [...favorites]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((entry) => entry.barcode);
}

export async function toggleProductFavorite(barcode: string): Promise<boolean> {
  const favorites = readJson<FavoriteEntry[]>(STORAGE_KEYS.favorites, []);
  const exists = favorites.some((entry) => entry.barcode === barcode);

  if (exists) {
    writeJson(
      STORAGE_KEYS.favorites,
      favorites.filter((entry) => entry.barcode !== barcode)
    );
    return false;
  }

  favorites.unshift({ barcode, createdAt: new Date().toISOString() });
  writeJson(STORAGE_KEYS.favorites, favorites);
  return true;
}

// --- Lista della spesa ---

export async function getShoppingItems(): Promise<ShoppingItem[]> {
  const items = readJson<ShoppingItem[]>(STORAGE_KEYS.shoppingItems, []);
  return [...items].sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function upsertShoppingItem(item: ShoppingItem): Promise<void> {
  const items = readJson<ShoppingItem[]>(STORAGE_KEYS.shoppingItems, []);
  const idx = items.findIndex((existing) => existing.id === item.id);
  if (idx >= 0) {
    items[idx] = item;
  } else {
    items.push(item);
  }
  writeJson(STORAGE_KEYS.shoppingItems, items);
}

export async function upsertShoppingItemsBatch(
  batch: ShoppingItem[]
): Promise<void> {
  const items = readJson<ShoppingItem[]>(STORAGE_KEYS.shoppingItems, []);
  const map = new Map<string, ShoppingItem>();
  for (const existing of items) {
    map.set(existing.id, existing);
  }
  for (const nextItem of batch) {
    map.set(nextItem.id, nextItem);
  }
  writeJson(STORAGE_KEYS.shoppingItems, Array.from(map.values()));
}

export async function deleteShoppingItem(id: string): Promise<void> {
  const items = readJson<ShoppingItem[]>(STORAGE_KEYS.shoppingItems, []);
  writeJson(
    STORAGE_KEYS.shoppingItems,
    items.filter((item) => item.id !== id)
  );
}

export async function clearCheckedShoppingItems(): Promise<void> {
  const items = readJson<ShoppingItem[]>(STORAGE_KEYS.shoppingItems, []);
  writeJson(
    STORAGE_KEYS.shoppingItems,
    items.filter((item) => !item.checked)
  );
}

// --- Impostazioni sincronizzazione famiglia (solo lista spesa) ---

export async function getSyncFamilyCode(): Promise<string | null> {
  return readJson<string | null>(STORAGE_KEYS.syncFamilyCode, null);
}

export async function saveSyncFamilyCode(
  familyCode: string | null
): Promise<void> {
  writeJson(STORAGE_KEYS.syncFamilyCode, familyCode);
}

export async function deleteAllUserData(): Promise<void> {
  for (const key of Object.values(STORAGE_KEYS)) {
    removeRaw(key);
  }
}
