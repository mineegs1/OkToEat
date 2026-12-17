import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { TactileButton } from '@/components/TactileButton';
import { deleteCachedProduct, getAllCachedProducts } from '@/db/database';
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

type CatalogFilter = 'all' | 'ocr' | 'off';

export default function PersonalCatalogScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadCatalog = useCallback(async () => {
    const items = await getAllCachedProducts();
    setProducts(items);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getAllCachedProducts()
        .then((items) => {
          if (active) setProducts(items);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const ocrCount = useMemo(
    () => products.filter((p) => p.source === 'ocr_manual').length,
    [products]
  );

  const offCount = products.length - ocrCount;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return products.filter((item) => {
      if (filter === 'ocr' && item.source !== 'ocr_manual') return false;
      if (filter === 'off' && item.source === 'ocr_manual') return false;

      if (!q) return true;
      const haystack = [item.name, item.brand ?? '', item.barcode]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, filter, searchQuery]);

  const handleDelete = (item: Product) => {
    Haptics.selectionAsync().catch(() => {});
    Alert.alert(t('catalogDeleteTitle'), t('catalogDeleteBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('confirmDeleteButton'),
        style: 'destructive',
        onPress: async () => {
          await deleteCachedProduct(item.barcode);
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning
          ).catch(() => {});
          await loadCatalog();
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
      { value: 'ocr', label: t('catalogFilterOcr'), count: ocrCount },
      { value: 'off', label: t('catalogFilterOff'), count: offCount },
    ];

  const emptyMessage = searchQuery.trim()
    ? t('catalogEmptySearch')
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
            {t('catalogTitle')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('catalogSubtitle')}
          </Text>
        </View>

        {/* Barra di ricerca */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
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
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Filtri: Tutti / Etichette OCR / Open Food Facts */}
        <View
          style={[
            styles.filterRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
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
                  styles.filterBtn,
                  selected && { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text
                  style={[
                    styles.filterBtnText,
                    {
                      color: selected ? colors.primary : colors.textSecondary,
                      fontWeight: selected ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {opt.label} ({opt.count})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Lista prodotti */}
        {filteredProducts.length === 0 ? (
          <BentoCard>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {emptyMessage}
            </Text>
          </BentoCard>
        ) : (
          <View style={styles.list}>
            {filteredProducts.map((item) => {
              const isOcr = item.source === 'ocr_manual';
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
                  style={styles.productCard}
                >
                  <View style={styles.cardMainRow}>
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        contentFit="contain"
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
                      <Text
                        style={[styles.productName, { color: colors.text }]}
                        numberOfLines={2}
                      >
                        {item.name}
                      </Text>

                      {item.brand ? (
                        <Text
                          style={[
                            styles.productBrand,
                            { color: colors.textSecondary },
                          ]}
                          numberOfLines={1}
                        >
                          {item.brand}
                        </Text>
                      ) : !isLocalOcrId(item.barcode) ? (
                        <Text
                          style={[
                            styles.productBrand,
                            { color: colors.textMuted },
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
                                : colors.background,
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
                            color={
                              isOcr ? colors.primary : colors.textSecondary
                            }
                          />
                          <Text
                            style={[
                              styles.sourceBadgeText,
                              {
                                color: isOcr
                                  ? colors.primary
                                  : colors.textSecondary,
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
                                { color: verdictStyle.text },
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  filterRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterBtnText: {
    fontSize: 12,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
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
  productName: {
    fontSize: 15,
    fontWeight: '700',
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
    fontWeight: '600',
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
    fontWeight: '700',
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
