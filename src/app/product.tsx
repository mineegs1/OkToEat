import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { FamilyVerdictSection } from '@/components/FamilyVerdictSection';
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import { translateOffTag } from '@/engine/allergenDictionary';
import { evaluateProductForFamily } from '@/engine/allergenEngine';
import { useLanguage } from '@/i18n/LanguageContext';
import {
    getPreferredIngredientsInfo,
    lookupProductByBarcode,
} from '@/services/openFoodFacts';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type ProductLookupResult } from '@/types/product';

export default function ProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ barcode?: string }>();
  const barcode = typeof params.barcode === 'string' ? params.barcode : '';

  const { colors } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState<ProductLookupResult | null>(null);

  const loadProduct = useCallback(
    async (forceRefresh = false) => {
      setIsLoading(true);
      const lookup = await lookupProductByBarcode(barcode, { forceRefresh });
      setResult(lookup);
      setIsLoading(false);
    },
    [barcode]
  );

  useEffect(() => {
    loadProduct(false);
  }, [loadProduct]);

  const evaluation = useMemo(() => {
    if (result?.status !== 'found') return null;
    return evaluateProductForFamily(result.product, profiles, language);
  }, [result, profiles, language]);

  // Vibrazione tattile differenziata in base al verdetto (utilissima per accessibilità)
  useEffect(() => {
    if (!evaluation || evaluation.profiles.length === 0) return;
    if (evaluation.overallVerdict === 'danger') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
    } else if (evaluation.overallVerdict === 'warning') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => {}
      );
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    }
  }, [evaluation]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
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

          {result?.status === 'found' ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                loadProduct(true);
              }}
              accessibilityRole="button"
              style={[
                styles.refreshBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="refresh" size={16} color={colors.primary} />
              <Text style={[styles.refreshText, { color: colors.primary }]}>
                {t('productRefreshButton')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {isLoading ? (
          <BentoCard style={styles.stateCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
              {t('productLoading')}
            </Text>
            <Text style={[styles.barcodeCode, { color: colors.textMuted }]}>
              {barcode}
            </Text>
          </BentoCard>
        ) : result?.status === 'found' ? (
          (() => {
            const { product, offlineFallback } = result;
            const ingredientsInfo = getPreferredIngredientsInfo(
              product,
              language
            );
            const ingredientsText = ingredientsInfo.text;
            const showOriginalLangBadge =
              ingredientsInfo.labelLanguage !== null &&
              ingredientsInfo.labelLanguage !== language;
            const originalLangLabel =
              ingredientsInfo.labelLanguage === 'it'
                ? t('ingredientsOriginalLabelIt')
                : ingredientsInfo.labelLanguage === 'en'
                  ? t('ingredientsOriginalLabelEn')
                  : t('ingredientsOriginalLabelOther');

            return (
              <>
                {/* 1. Verdetto Famiglia subito in alto */}
                {evaluation ? (
                  <FamilyVerdictSection
                    evaluation={evaluation}
                    onAddProfile={() => router.push('/profile-editor')}
                  />
                ) : null}

                {/* 2. Scheda Prodotto */}
                <BentoCard style={styles.heroCard}>
                  <View style={styles.sourceRow}>
                    <View
                      style={[
                        styles.sourcePill,
                        {
                          backgroundColor:
                            product.source === 'cache'
                              ? colors.safeSoft
                              : colors.primarySoft,
                        },
                      ]}
                    >
                      <Ionicons
                        name={
                          product.source === 'cache'
                            ? 'cloud-offline-outline'
                            : 'globe-outline'
                        }
                        size={14}
                        color={
                          product.source === 'cache'
                            ? colors.safe
                            : colors.primary
                        }
                      />
                      <Text
                        style={[
                          styles.sourcePillText,
                          {
                            color:
                              product.source === 'cache'
                                ? colors.safeText
                                : colors.primary,
                          },
                        ]}
                      >
                        {product.source === 'cache'
                          ? t('productSourceCache')
                          : t('productSourceOnline')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.productHeader}>
                    {product.imageUrl ? (
                      <Image
                        source={{ uri: product.imageUrl }}
                        contentFit="contain"
                        style={[
                          styles.productImage,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.productImagePlaceholder,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name="cube-outline"
                          size={30}
                          color={colors.textMuted}
                        />
                      </View>
                    )}

                    <View style={styles.productMeta}>
                      <Text
                        style={[styles.productName, { color: colors.text }]}
                      >
                        {product.name}
                      </Text>
                      {product.brand ? (
                        <Text
                          style={[
                            styles.productBrand,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {product.brand}
                          {product.quantity ? ` · ${product.quantity}` : ''}
                        </Text>
                      ) : null}
                      <Text
                        style={[
                          styles.barcodeLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        {t('productBarcodeLabel')}: {product.barcode}
                      </Text>
                    </View>
                  </View>

                  {offlineFallback ? (
                    <View
                      style={[
                        styles.noticeBox,
                        {
                          backgroundColor: colors.warningSoft,
                          borderColor: colors.warningBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name="cloud-offline"
                        size={18}
                        color={colors.warning}
                      />
                      <Text
                        style={[
                          styles.noticeText,
                          { color: colors.warningText },
                        ]}
                      >
                        {t('productOfflineFallback')}
                      </Text>
                    </View>
                  ) : null}
                </BentoCard>

                {/* 3. Lista Ingredienti */}
                <BentoCard style={styles.sectionCard}>
                  <View style={styles.ingredientsHeaderRow}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      {t('productIngredientsTitle')}
                    </Text>
                    {showOriginalLangBadge ? (
                      <View
                        style={[
                          styles.langBadge,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.langBadgeText,
                            { color: colors.textMuted },
                          ]}
                        >
                          {originalLangLabel}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {product.hasIngredientsData && ingredientsText ? (
                    <Text
                      style={[
                        styles.ingredientsText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {ingredientsText}
                    </Text>
                  ) : (
                    <View style={styles.missingIngredientsWrap}>
                      <VerdictBadge
                        level="warning"
                        label={t('productIngredientsMissingTitle')}
                      />
                      <Text
                        style={[
                          styles.sectionBody,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t('productIngredientsMissingBody')}
                      </Text>
                    </View>
                  )}
                </BentoCard>

                {/* 4. Tag Allergeni & Tracce tradotti nella lingua dell'app */}
                <BentoCard style={styles.sectionCard}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    {t('productAllergensTagsTitle')}
                  </Text>
                  {product.allergensTags.length > 0 ? (
                    <View style={styles.tagsWrap}>
                      {product.allergensTags.map((tag) => (
                        <View
                          key={tag}
                          style={[
                            styles.tag,
                            { backgroundColor: colors.dangerSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              { color: colors.dangerText },
                            ]}
                          >
                            {translateOffTag(tag, language)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text
                      style={[styles.mutedText, { color: colors.textMuted }]}
                    >
                      {t('productNoneDeclared')}
                    </Text>
                  )}

                  <Text
                    style={[
                      styles.sectionTitle,
                      styles.spacedTitle,
                      { color: colors.text },
                    ]}
                  >
                    {t('productTracesTagsTitle')}
                  </Text>
                  {product.tracesTags.length > 0 ? (
                    <View style={styles.tagsWrap}>
                      {product.tracesTags.map((tag) => (
                        <View
                          key={tag}
                          style={[
                            styles.tag,
                            { backgroundColor: colors.warningSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              { color: colors.warningText },
                            ]}
                          >
                            {translateOffTag(tag, language)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text
                      style={[styles.mutedText, { color: colors.textMuted }]}
                    >
                      {t('productNoneDeclared')}
                    </Text>
                  )}
                </BentoCard>

                {/* Attribuzione Open Food Facts ODbL */}
                <Text
                  style={[styles.attributionText, { color: colors.textMuted }]}
                >
                  {t('productOffAttribution')}
                </Text>
              </>
            );
          })()
        ) : result?.status === 'not_found' ? (
          <BentoCard style={styles.stateCard}>
            <VerdictBadge level="warning" label={t('productNotFoundTitle')} />
            <Text style={[styles.barcodeCode, { color: colors.textMuted }]}>
              {t('productBarcodeLabel')}: {result.barcode}
            </Text>
            <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
              {t('productNotFoundBody')}
            </Text>
          </BentoCard>
        ) : (
          <BentoCard style={styles.stateCard}>
            <VerdictBadge
              level="warning"
              label={t('productNetworkErrorTitle')}
            />
            <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
              {t('productNetworkErrorBody')}
            </Text>
            <TactileButton
              title={t('productRetryButton')}
              icon="refresh-outline"
              onPress={() => loadProduct(true)}
            />
          </BentoCard>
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
          title={t('productScanAnother')}
          icon="barcode-outline"
          onPress={() => router.back()}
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
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  refreshText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stateCard: {
    gap: spacing.md,
    alignItems: 'stretch',
  },
  stateBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  barcodeCode: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroCard: {
    gap: spacing.md,
  },
  sourceRow: {
    flexDirection: 'row',
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  sourcePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  productHeader: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  productImage: {
    width: 82,
    height: 82,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  productImagePlaceholder: {
    width: 82,
    height: 82,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productMeta: {
    flex: 1,
    gap: 4,
  },
  productName: {
    fontSize: 20,
    fontWeight: '800',
  },
  productBrand: {
    fontSize: 14,
    fontWeight: '600',
  },
  barcodeLabel: {
    fontSize: 12,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  sectionCard: {
    gap: spacing.sm,
  },
  ingredientsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  langBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  langBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  spacedTitle: {
    marginTop: spacing.sm,
  },
  sectionBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  ingredientsText: {
    fontSize: 14,
    lineHeight: 22,
  },
  missingIngredientsWrap: {
    gap: spacing.sm,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '600',
  },
  mutedText: {
    fontSize: 13,
  },
  attributionText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
