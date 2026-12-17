import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { saveCachedProduct } from '@/db/database';
import { useLanguage } from '@/i18n/LanguageContext';
import { type Language } from '@/i18n/translations';
import { findSafeAlternatives } from '@/services/alternativesService';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import {
  type AlternativesSearchResult,
  type Product,
} from '@/types/product';
import { type FamilyProfile } from '@/types/profile';

interface SafeAlternativesSectionProps {
  product: Product;
  profiles: FamilyProfile[];
  onSelectAlternative: (barcode: string) => void;
}

interface FetchedAlternativesState {
  product: Product;
  profiles: FamilyProfile[];
  language: Language;
  retryNonce: number;
  result: AlternativesSearchResult;
}

export function SafeAlternativesSection({
  product,
  profiles,
  onSelectAlternative,
}: SafeAlternativesSectionProps) {
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();

  const hasCategories = product.categoriesTags.length > 0;
  const [retryNonce, setRetryNonce] = useState(0);
  const [fetched, setFetched] = useState<FetchedAlternativesState | null>(null);

  useEffect(() => {
    if (!hasCategories) return;
    let active = true;

    findSafeAlternatives(product, profiles, language)
      .then((res) => {
        if (active) {
          setFetched({
            product,
            profiles,
            language,
            retryNonce,
            result: res,
          });
        }
      })
      .catch((error) => {
        if (active) {
          setFetched({
            product,
            profiles,
            language,
            retryNonce,
            result: {
              status: 'network_error',
              alternatives: [],
              searchedCategory: null,
              errorDetail:
                error instanceof Error ? error.message : 'Unknown error',
            },
          });
        }
      });

    return () => {
      active = false;
    };
  }, [hasCategories, product, profiles, language, retryNonce]);

  const isCurrent =
    fetched !== null &&
    fetched.product === product &&
    fetched.profiles === profiles &&
    fetched.language === language &&
    fetched.retryNonce === retryNonce;

  const isLoading = hasCategories && !isCurrent;
  const searchResult: AlternativesSearchResult | null = !hasCategories
    ? { status: 'no_category', alternatives: [], searchedCategory: null }
    : isCurrent
      ? fetched.result
      : null;

  if (!isLoading && searchResult?.status === 'no_category') {
    return null;
  }

  const handleOpenAlternative = async (alt: Product) => {
    Haptics.selectionAsync().catch(() => {});
    await saveCachedProduct(alt).catch(() => {});
    onSelectAlternative(alt.barcode);
  };

  return (
    <BentoCard style={styles.sectionCard}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View
            style={[styles.iconBadge, { backgroundColor: colors.safeSoft }]}
          >
            <Ionicons name="sparkles" size={18} color={colors.safe} />
          </View>
          <View style={styles.titleTextWrap}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: fonts.display },
              ]}
            >
              {t('alternativesTitle')}
            </Text>
            <Text
              style={[
                styles.sectionSubtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('alternativesSubtitle')}
            </Text>
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingRow}>
          <OkiMascot size={36} mood="inspect" />
          <ActivityIndicator size="small" color={colors.primary} />
          <Text
            style={[
              styles.statusText,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {t('alternativesLoading')}
          </Text>
        </View>
      ) : searchResult?.status === 'network_error' ? (
        <View style={styles.retryWrap}>
          <Text
            style={[
              styles.statusText,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {t('alternativesNetworkError')}
          </Text>
          {searchResult.errorDetail ? (
            <Text
              style={[
                styles.detailText,
                { color: colors.textMuted, fontFamily: fonts.regular },
              ]}
            >
              ({searchResult.errorDetail})
            </Text>
          ) : null}
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setRetryNonce((prev) => prev + 1);
            }}
            accessibilityRole="button"
            style={[
              styles.retryBtn,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <Ionicons name="refresh" size={16} color={colors.primary} />
            <Text
              style={[
                styles.retryBtnText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('alternativesRetry')}
            </Text>
          </Pressable>
        </View>
      ) : searchResult && searchResult.alternatives.length > 0 ? (
        <View style={styles.list}>
          {searchResult.alternatives.map((alt) => (
            <Pressable
              key={alt.barcode}
              onPress={() => handleOpenAlternative(alt)}
              accessibilityRole="button"
              accessibilityLabel={`${alt.name}. ${t('alternativesGreenTag')}`}
              style={[
                styles.altRow,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.safeBorder,
                },
              ]}
            >
              {alt.imageUrl ? (
                <Image
                  source={{ uri: alt.imageUrl }}
                  contentFit="contain"
                  style={[
                    styles.altImage,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.altImagePlaceholder,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="cube-outline"
                    size={22}
                    color={colors.textMuted}
                  />
                </View>
              )}

              <View style={styles.altMeta}>
                <Text
                  style={[
                    styles.altName,
                    { color: colors.text, fontFamily: fonts.bold },
                  ]}
                  numberOfLines={2}
                >
                  {alt.name}
                </Text>
                {alt.brand ? (
                  <Text
                    style={[
                      styles.altBrand,
                      { color: colors.textSecondary, fontFamily: fonts.medium },
                    ]}
                    numberOfLines={1}
                  >
                    {alt.brand}
                  </Text>
                ) : null}
                <View
                  style={[
                    styles.greenTag,
                    { backgroundColor: colors.safeSoft },
                  ]}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={13}
                    color={colors.safe}
                  />
                  <Text
                    style={[
                      styles.greenTagText,
                      { color: colors.safeText, fontFamily: fonts.bold },
                    ]}
                  >
                    {t('alternativesGreenTag')}
                  </Text>
                </View>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ))}

          <Text
            style={[
              styles.safetyNote,
              { color: colors.textMuted, fontFamily: fonts.medium },
            ]}
          >
            {t('alternativesSafetyNote')}
          </Text>
        </View>
      ) : (
        <Text
          style={[
            styles.statusText,
            { color: colors.textSecondary, fontFamily: fonts.medium },
          ]}
        >
          {t('alternativesEmpty')}
        </Text>
      )}
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: spacing.md,
  },
  header: {
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTextWrap: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    fontSize: 17,
  },
  sectionSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  statusText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
  detailText: {
    fontSize: 12,
  },
  retryWrap: {
    gap: spacing.sm,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  retryBtnText: {
    fontSize: 13,
  },
  list: {
    gap: spacing.sm,
  },
  altRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  altImage: {
    width: 54,
    height: 54,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  altImagePlaceholder: {
    width: 54,
    height: 54,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  altMeta: {
    flex: 1,
    gap: 3,
  },
  altName: {
    fontSize: 14,
  },
  altBrand: {
    fontSize: 12,
  },
  greenTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    marginTop: 2,
  },
  greenTagText: {
    fontSize: 11,
  },
  safetyNote: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
});
