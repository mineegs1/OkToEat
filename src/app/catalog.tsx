import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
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
import { OkiMascot } from '@/components/OkiMascot';
import { TactileButton } from '@/components/TactileButton';
import {
  deleteCachedProduct,
  getAllCachedProducts,
  getFavoriteBarcodes,
  getScanHistory,
} from '@/db/database';
import {
  evaluateProductForFamily,
  type SafetyVerdict,
} from '@/engine/allergenEngine';
import { useLanguage } from '@/i18n/LanguageContext';
import { isLocalOcrId } from '@/services/openFoodFacts';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type Product } from '@/types/product';
import { type ScanHistoryEntry } from '@/types/shopping';

type CatalogFilter = 'all' | 'favorites' | 'history' | 'ocr' | 'off';

export default function PersonalCatalogScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const [products, setProducts] = useState<Product[]>([]);
  const [favoriteBarcodes, setFavoriteBarcodes] = useState<string[]>([]);
  const [historyEntries, setHistoryEntries] = useState<ScanHistoryEntry[]>([]);
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadCatalog = useCallback(async () => {
    const [items, favs, history] = await Promise.all([
      getAllCachedProducts(),
      getFavoriteBarcodes(),
      getScanHistory(100),
    ]);
    setProducts(items);
    setFavoriteBarcodes(favs);
    setHistoryEntries(history);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        getAllCachedProducts(),
        getFavoriteBarcodes(),
        getScanHistory(100),
      ])
        .then(([items, favs, history]) => {
          if (active) {
            setProducts(items);
            setFavoriteBarcodes(favs);
            setHistoryEntries(history);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const favoriteSet = useMemo(
    () => new Set(favoriteBarcodes),
    [favoriteBarcodes]
  );

  const historyOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    historyEntries.forEach((entry, index) => {
      map.set(entry.barcode, index);
    });
    return map;
  }, [historyEntries]);

  const ocrCount = useMemo(
    () => products.filter((p) => p.source === 'ocr_manual').length,
    [products]
  );

  const offCount = products.length - ocrCount;

  const favCount = useMemo(
    () => products.filter((p) => favoriteSet.has(p.barcode)).length,
    [products, favoriteSet]
  );

  const historyCount = useMemo(
    () => products.filter((p) => historyOrderMap.has(p.barcode)).length,
    [products, historyOrderMap]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((item) => {
      if (filter === 'favorites' && !favoriteSet.has(item.barcode)) return false;
      if (filter === 'history' && !historyOrderMap.has(item.barcode))
        return false;
      if (filter === 'ocr' && item.source !== 'ocr_manual') return false;
      if (filter === 'off' && item.source === 'ocr_manual') return false;

      if (!q) return true;
      const haystack = [item.name, item.brand ?? '', item.barcode]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (filter === 'history') {
      return [...list].sort(
        (a, b) =>
          (historyOrderMap.get(a.barcode) ?? 999) -
          (historyOrderMap.get(b.barcode) ?? 999)
      );
    }

    return list;
  }, [products, filter, searchQuery, favoriteSet, historyOrderMap]);

  const handleDelete = (item: Product) => {
    Haptics.selectionAsync().catch(() => {});

    const performDelete = async () => {
      await deleteCachedProduct(item.barcode);
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});
      await loadCatalog();
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(
        `${t('catalogDeleteTitle')}\n\n${t('catalogDeleteBody')}`
      );
      if (confirmed) {
        void performDelete();
      }
      return;
    }

    Alert.alert(t('catalogDeleteTitle'), t('catalogDeleteBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('confirmDeleteButton'),
        style: 'destructive',
        onPress: () => {
          void performDelete();
        },
      },
    ]);
  };

  const getVerdictChipStyle = (verdict: SafetyVerdict) => {
    if (verdict === 'danger') {
      return {
        bg: colors.dangerSoft,
        text: colors.dangerText,
        iconColor: colors.danger,
        icon: 'close-circle' as const,
        label: t('profileVerdictDanger'),
      };
    }
    if (verdict === 'warning') {
      return {
        bg: colors.warningSoft,
        text: colors.warningText,
        iconColor: colors.warning,
        icon: 'warning' as const,
        label: t('profileVerdictWarning'),
      };
    }
    return {
      bg: colors.safeSoft,
      text: colors.safeText,
      iconColor: colors.safe,
      icon: 'checkmark-circle' as const,
      label: t('profileVerdictSafe'),
    };
  };

  const filterOptions: { value: CatalogFilter; label: string; count: number }[] =
    [
      { value: 'all', label: t('catalogFilterAll'), count: products.length },
      {
        value: 'favorites',
        label: t('catalogFilterFavorites'),
        count: favCount,
      },
      {
        value: 'history',
        label: t('catalogFilterHistory'),
        count: historyCount,
      },
      { value: 'ocr', label: t('catalogFilterOcr'), count: ocrCount },
      { value: 'off', label: t('catalogFilterOff'), count: offCount },
    ];

  const emptyMessage = searchQuery.trim()
    ? t('catalogEmptySearch')
    : filter === 'favorites'
      ? t('catalogEmptyFavorites')
      : filter === 'history'
        ? t('catalogEmptyHistory')
        : filter === 'ocr'
          ? t('catalogEmptyOcr')
          : t('catalogEmptyAll');

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
          accessibilityRole="button"
          style={styles.backRow}
        >
          <Ionicons name="chevron-back" size={20} color={colors.primary} />
          <Text
            style={[
              styles.backText,
              { color: colors.primary, fontFamily: fonts.bold },
            ]}
          >
            {t('backButton')}
          </Text>
        </Pressable>

        <View style={styles.headerRow}>
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('catalogTitle')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('catalogSubtitle')}
            </Text>
          </View>
          <OkiMascot
            size={54}
            mood="inspect"
            showBadge
            badgeColor={colors.primary}
          />
        </View>

        {/* Barra di ricerca */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderBottomColor: colors.borderStrong,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('catalogSearchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={[
              styles.searchInput,
              { color: colors.text, fontFamily: fonts.medium },
            ]}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('cancelButton')}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Filtri scorrevoli: Tutti / Preferiti / Recenti / OCR / Open Food Facts */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {filterOptions.map((opt) => {
            const selected = filter === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setFilter(opt.value);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: selected
                      ? colors.primarySoft
                      : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                    borderBottomColor: selected
                      ? colors.primary
                      : colors.borderStrong,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    {
                      color: selected ? colors.primary : colors.textSecondary,
                      fontFamily: selected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {opt.label} ({opt.count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Lista prodotti */}
        {filteredProducts.length === 0 ? (
          <BentoCard style={styles.emptyCard}>
            <OkiMascot size={74} mood="inspect" />
            <Text
              style={[
                styles.emptyText,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {emptyMessage}
            </Text>
          </BentoCard>
        ) : (
          <View style={styles.list}>
            {filteredProducts.map((item) => {
              const isOcr = item.source === 'ocr_manual';
              const isFav = favoriteSet.has(item.barcode);
              const evalResult =
                profiles.length > 0
                  ? evaluateProductForFamily(item, profiles, language)
                  : null;
              const verdictStyle = evalResult
                ? getVerdictChipStyle(evalResult.overallVerdict)
                : null;

              return (
                <BentoCard
                  key={item.barcode}
                  onPress={() =>
                    router.push({
                      pathname: '/product',
                      params: { barcode: item.barcode },
                    })
                  }
                  accessibilityLabel={
                    verdictStyle
                      ? `${item.name}, ${verdictStyle.label}`
                      : item.name
                  }
                  style={styles.productCard}
                >
                  <View style={styles.cardMainRow}>
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        contentFit={isOcr ? 'cover' : 'contain'}
                        style={[
                          styles.thumb,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.thumbPlaceholder,
                          {
                            backgroundColor: isOcr
                              ? colors.primarySoft
                              : colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            isOcr ? 'document-text-outline' : 'cube-outline'
                          }
                          size={24}
                          color={isOcr ? colors.primary : colors.textMuted}
                        />
                      </View>
                    )}

                    <View style={styles.cardInfo}>
                      <View style={styles.nameRow}>
                        <Text
                          style={[
                            styles.productName,
                            { color: colors.text, fontFamily: fonts.bold },
                          ]}
                          numberOfLines={2}
                        >
                          {item.name}
                        </Text>
                        {isFav ? (
                          <Ionicons
                            name="heart"
                            size={15}
                            color={colors.danger}
                          />
                        ) : null}
                      </View>

                      {item.brand ? (
                        <Text
                          style={[
                            styles.productBrand,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.medium,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.brand}
                        </Text>
                      ) : !isLocalOcrId(item.barcode) ? (
                        <Text
                          style={[
                            styles.productBrand,
                            { color: colors.textMuted, fontFamily: fonts.medium },
                          ]}
                          numberOfLines={1}
                        >
                          {item.barcode}
                        </Text>
                      ) : null}

                      <View style={styles.badgesRow}>
                        <View
                          style={[
                            styles.sourceBadge,
                            {
                              backgroundColor: isOcr
                                ? colors.primarySoft
                                : colors.accentSoft,
                            },
                          ]}
                        >
                          <Ionicons
                            name={
                              isOcr
                                ? 'document-text-outline'
                                : 'cloud-offline-outline'
                            }
                            size={12}
                            color={isOcr ? colors.primary : colors.accent}
                          />
                          <Text
                            style={[
                              styles.sourceBadgeText,
                              {
                                color: isOcr
                                  ? colors.primary
                                  : colors.accentText,
                                fontFamily: fonts.semiBold,
                              },
                            ]}
                          >
                            {isOcr
                              ? t('productSourceOcr')
                              : t('productSourceCache')}
                          </Text>
                        </View>

                        {verdictStyle ? (
                          <View
                            style={[
                              styles.verdictBadge,
                              { backgroundColor: verdictStyle.bg },
                            ]}
                          >
                            <Ionicons
                              name={verdictStyle.icon}
                              size={12}
                              color={verdictStyle.iconColor}
                            />
                            <Text
                              style={[
                                styles.verdictBadgeText,
                                {
                                  color: verdictStyle.text,
                                  fontFamily: fonts.bold,
                                },
                              ]}
                            >
                              {verdictStyle.label}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <Pressable
                      onPress={() => handleDelete(item)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={t('confirmDeleteButton')}
                      style={styles.deleteBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={19}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  </View>
                </BentoCard>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
        ]}
      >
        <TactileButton
          title={t('catalogAddOcrButton')}
          icon="camera-outline"
          onPress={() => router.push('/label-ocr')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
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
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  header: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  filterScroll: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  filterPill: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillText: {
    fontSize: 13,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  list: {
    gap: spacing.sm,
  },
  productCard: {
    padding: spacing.md,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  productName: {
    flex: 1,
    fontSize: 15,
  },
  productBrand: {
    fontSize: 12,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  sourceBadgeText: {
    fontSize: 11,
  },
  verdictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
  },
  verdictBadgeText: {
    fontSize: 11,
  },
  deleteBtn: {
    padding: 6,
  },
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
