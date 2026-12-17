import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import {
    clearCheckedShoppingItems,
    deleteShoppingItem,
    getAllCachedProducts,
    getShoppingItems,
    getSyncFamilyCode,
    saveSyncFamilyCode,
    upsertShoppingItem,
    upsertShoppingItemsBatch,
} from '@/db/database';
import {
    evaluateProductForFamily,
    type SafetyVerdict,
} from '@/engine/allergenEngine';
import { useLanguage } from '@/i18n/LanguageContext';
import {
    deleteRemoteShoppingItem,
    generateFamilyCode,
    isSupabaseConfigured,
    isValidFamilyCode,
    normalizeFamilyCode,
    syncShoppingListWithSupabase,
} from '@/services/shoppingSyncService';
import { createLocalId, useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type Product } from '@/types/product';
import { type ShoppingItem, type SyncStatus } from '@/types/shopping';

export default function ShoppingListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [productsByBarcode, setProductsByBarcode] = useState<
    Record<string, Product>
  >({});
  const [newItemText, setNewItemText] = useState('');

  const [familyCode, setFamilyCode] = useState('');
  const [savedFamilyCode, setSavedFamilyCode] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured() ? 'idle' : 'unconfigured'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [savedItems, cachedProducts, code] = await Promise.all([
      getShoppingItems(),
      getAllCachedProducts(),
      getSyncFamilyCode(),
    ]);

    const map: Record<string, Product> = {};
    for (const prod of cachedProducts) {
      map[prod.barcode] = prod;
    }

    setItems(savedItems);
    setProductsByBarcode(map);
    setSavedFamilyCode(code);
    setFamilyCode(code ?? '');
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData().catch(() => {});
    }, [loadData])
  );

  const toBuyItems = useMemo(
    () => items.filter((item) => !item.checked),
    [items]
  );

  const checkedItems = useMemo(
    () => items.filter((item) => item.checked),
    [items]
  );

  const runSync = useCallback(
    async (codeToUse: string, currentItems: ShoppingItem[]) => {
      if (!isSupabaseConfigured()) {
        setSyncStatus('unconfigured');
        return;
      }

      setSyncStatus('syncing');
      setSyncError(null);

      const res = await syncShoppingListWithSupabase(codeToUse, currentItems);

      if (res.status === 'synced') {
        await upsertShoppingItemsBatch(res.mergedItems);
        setItems(res.mergedItems);
        setSyncStatus('synced');
      } else if (res.status === 'unconfigured') {
        setSyncStatus('unconfigured');
      } else {
        setSyncStatus('error');
        setSyncError(res.message);
      }
    },
    []
  );

  const handleAddItem = async () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    const nextItem: ShoppingItem = {
      id: createLocalId('shop'),
      name: trimmed,
      barcode: null,
      checked: false,
      updatedAt: new Date().toISOString(),
    };

    await upsertShoppingItem(nextItem);
    const updated = [nextItem, ...items];
    setItems(updated);
    setNewItemText('');

    if (savedFamilyCode && isSupabaseConfigured()) {
      runSync(savedFamilyCode, updated).catch(() => {});
    }
  };

  const handleToggleItem = async (item: ShoppingItem) => {
    Haptics.selectionAsync().catch(() => {});

    const nextItem: ShoppingItem = {
      ...item,
      checked: !item.checked,
      updatedAt: new Date().toISOString(),
    };

    await upsertShoppingItem(nextItem);
    const updated = items.map((i) => (i.id === item.id ? nextItem : i));
    setItems(updated);

    if (savedFamilyCode && isSupabaseConfigured()) {
      runSync(savedFamilyCode, updated).catch(() => {});
    }
  };

  const handleDeleteItem = async (item: ShoppingItem) => {
    Haptics.selectionAsync().catch(() => {});
    await deleteShoppingItem(item.id);
    const updated = items.filter((i) => i.id !== item.id);
    setItems(updated);

    if (savedFamilyCode && isSupabaseConfigured()) {
      deleteRemoteShoppingItem(savedFamilyCode, item.id).catch(() => {});
    }
  };

  const handleClearChecked = async () => {
    if (checkedItems.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {}
    );

    const toRemove = [...checkedItems];
    await clearCheckedShoppingItems();
    setItems(toBuyItems);

    if (savedFamilyCode && isSupabaseConfigured()) {
      for (const item of toRemove) {
        deleteRemoteShoppingItem(savedFamilyCode, item.id).catch(() => {});
      }
    }
  };

  const handleGenerateCode = () => {
    Haptics.selectionAsync().catch(() => {});
    const generated = generateFamilyCode();
    setFamilyCode(generated);
    setSyncError(null);
  };

  const handleSaveAndSync = async () => {
    const normalized = normalizeFamilyCode(familyCode);
    if (!isValidFamilyCode(normalized)) {
      setSyncError(t('shoppingSyncInvalidCode'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      return;
    }

    setFamilyCode(normalized);
    setSavedFamilyCode(normalized);
    await saveSyncFamilyCode(normalized);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await runSync(normalized, items);
  };

  const handleDisconnectSync = async () => {
    Haptics.selectionAsync().catch(() => {});
    await saveSyncFamilyCode(null);
    setSavedFamilyCode(null);
    setFamilyCode('');
    setSyncError(null);
    setSyncStatus(isSupabaseConfigured() ? 'idle' : 'unconfigured');
  };

  const getVerdictDotColor = (verdict: SafetyVerdict) => {
    if (verdict === 'danger') return colors.danger;
    if (verdict === 'warning') return colors.warning;
    return colors.safe;
  };

  const renderShoppingRow = (item: ShoppingItem) => {
    const linkedProduct = item.barcode ? productsByBarcode[item.barcode] : null;
    const verdict =
      linkedProduct && profiles.length > 0
        ? evaluateProductForFamily(linkedProduct, profiles, language)
            .overallVerdict
        : null;

    return (
      <View
        key={item.id}
        style={[
          styles.itemRow,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            opacity: item.checked ? 0.65 : 1,
          },
        ]}
      >
        <Pressable
          onPress={() => handleToggleItem(item)}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.checked }}
          style={styles.checkWrap}
        >
          <Ionicons
            name={item.checked ? 'checkmark-circle' : 'ellipse-outline'}
            size={24}
            color={item.checked ? colors.safe : colors.textMuted}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            if (item.barcode) {
              router.push({
                pathname: '/product',
                params: { barcode: item.barcode },
              });
            } else {
              handleToggleItem(item);
            }
          }}
          style={styles.itemBody}
        >
          <Text
            style={[
              styles.itemName,
              {
                color: colors.text,
                textDecorationLine: item.checked ? 'line-through' : 'none',
              },
            ]}
            numberOfLines={2}
          >
            {item.name}
          </Text>

          {verdict ? (
            <View style={styles.verdictInline}>
              <View
                style={[
                  styles.verdictDot,
                  { backgroundColor: getVerdictDotColor(verdict) },
                ]}
              />
              <Text
                style={[styles.verdictInlineText, { color: colors.textMuted }]}
              >
                {verdict === 'danger'
                  ? t('profileVerdictDanger')
                  : verdict === 'warning'
                    ? t('profileVerdictWarning')
                    : t('profileVerdictSafe')}
              </Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => handleDeleteItem(item)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('confirmDeleteButton')}
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.back();
            }}
            accessibilityRole="button"
            style={styles.backRow}
          >
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
            <Text style={[styles.backText, { color: colors.primary }]}>
              {t('backButton')}
            </Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('shoppingTitle')}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t('shoppingSubtitle')}
            </Text>
          </View>

          {/* Aggiunta rapida articolo */}
          <BentoCard style={styles.addCard}>
            <View style={styles.addRow}>
              <TextInput
                value={newItemText}
                onChangeText={setNewItemText}
                placeholder={t('shoppingAddPlaceholder')}
                placeholderTextColor={colors.textMuted}
                returnKeyType="done"
                onSubmitEditing={handleAddItem}
                style={[
                  styles.addInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              />
              <Pressable
                onPress={handleAddItem}
                accessibilityRole="button"
                style={[styles.addBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="add" size={22} color={colors.onPrimary} />
              </Pressable>
            </View>
          </BentoCard>

          {/* Lista articoli */}
          {items.length === 0 ? (
            <BentoCard>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('shoppingEmpty')}
              </Text>
            </BentoCard>
          ) : (
            <>
              {toBuyItems.length > 0 ? (
                <BentoCard style={styles.sectionCard}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('shoppingToBuySection')} ({toBuyItems.length})
                  </Text>
                  <View style={styles.list}>
                    {toBuyItems.map(renderShoppingRow)}
                  </View>
                </BentoCard>
              ) : null}

              {checkedItems.length > 0 ? (
                <BentoCard style={styles.sectionCard}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {t('shoppingCheckedSection')} ({checkedItems.length})
                    </Text>
                    <Pressable
                      onPress={handleClearChecked}
                      accessibilityRole="button"
                      style={[
                        styles.clearBtn,
                        { backgroundColor: colors.dangerSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.clearBtnText,
                          { color: colors.dangerText },
                        ]}
                      >
                        {t('shoppingClearChecked')}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.list}>
                    {checkedItems.map(renderShoppingRow)}
                  </View>
                </BentoCard>
              ) : null}
            </>
          )}

          {/* Pannello Condivisione Famiglia (Supabase opzionale) */}
          <BentoCard style={styles.sectionCard}>
            <View style={styles.syncHeader}>
              <Ionicons
                name="cloud-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('shoppingSyncTitle')}
              </Text>
            </View>
            <Text style={[styles.syncSubtitle, { color: colors.textSecondary }]}>
              {t('shoppingSyncSubtitle')}
            </Text>

            <View style={styles.codeRow}>
              <TextInput
                value={familyCode}
                onChangeText={(val) => {
                  setFamilyCode(val.toUpperCase());
                  if (syncError) setSyncError(null);
                }}
                placeholder={t('shoppingSyncCodePlaceholder')}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                maxLength={13}
                style={[
                  styles.addInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.background,
                    borderColor: syncError ? colors.danger : colors.border,
                  },
                ]}
              />
              <Pressable
                onPress={handleGenerateCode}
                accessibilityRole="button"
                style={[
                  styles.secondaryPill,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.secondaryPillText, { color: colors.primary }]}
                >
                  {t('shoppingSyncGenerate')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.syncActionsRow}>
              <Pressable
                onPress={handleSaveAndSync}
                disabled={syncStatus === 'syncing'}
                accessibilityRole="button"
                style={[
                  styles.syncPrimaryBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: syncStatus === 'syncing' ? 0.65 : 1,
                  },
                ]}
              >
                {syncStatus === 'syncing' ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Ionicons
                    name="sync-outline"
                    size={17}
                    color={colors.onPrimary}
                  />
                )}
                <Text
                  style={[
                    styles.syncPrimaryBtnText,
                    { color: colors.onPrimary },
                  ]}
                >
                  {t('shoppingSyncSaveAndSync')}
                </Text>
              </Pressable>

              {savedFamilyCode ? (
                <Pressable
                  onPress={handleDisconnectSync}
                  accessibilityRole="button"
                  style={[
                    styles.secondaryPill,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.secondaryPillText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t('shoppingSyncDisconnect')}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {syncError ? (
              <Text style={[styles.syncFeedback, { color: colors.danger }]}>
                {syncError}
              </Text>
            ) : syncStatus === 'synced' ? (
              <Text style={[styles.syncFeedback, { color: colors.safeText }]}>
                {t('shoppingSyncStatusSynced')}
              </Text>
            ) : syncStatus === 'unconfigured' ? (
              <Text style={[styles.syncFeedback, { color: colors.textMuted }]}>
                {t('shoppingSyncStatusUnconfigured')}
              </Text>
            ) : syncStatus === 'error' ? (
              <Text style={[styles.syncFeedback, { color: colors.danger }]}>
                {t('shoppingSyncStatusError')}
              </Text>
            ) : null}
          </BentoCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 4,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  addCard: {
    padding: spacing.md,
  },
  addRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  addInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  addBtn: {
    width: 48,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  clearBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    gap: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  checkWrap: {
    padding: 2,
  },
  itemBody: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
  },
  verdictInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verdictDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  verdictInlineText: {
    fontSize: 12,
  },
  deleteBtn: {
    padding: 6,
  },
  syncHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  syncSubtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  codeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  secondaryPill: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  syncActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  syncPrimaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  syncPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  syncFeedback: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
  },
});
