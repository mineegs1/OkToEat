import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { OkiMascot } from '@/components/OkiMascot';
import { SafeAlternativesSection } from '@/components/SafeAlternativesSection';
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import {
  getShoppingItems,
  isProductFavorite,
  recordScanHistory,
  toggleProductFavorite,
  upsertShoppingItem,
} from '@/db/database';
import { translateOffTag } from '@/engine/allergenDictionary';
import { evaluateProductForFamily } from '@/engine/allergenEngine';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  getPreferredIngredientsInfo,
  isLocalOcrId,
  lookupProductByBarcode,
} from '@/services/openFoodFacts';
import { createLocalId, useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type ProductLookupResult } from '@/types/product';

export default function ProductScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ barcode?: string }>();
  const barcode = typeof params.barcode === 'string' ? params.barcode : '';

  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const [isLoading, setIsLoading] = useState(true);
  const [result, setResult] = useState<ProductLookupResult | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isInShoppingList, setIsInShoppingList] = useState(false);

  const syncProductMeta = useCallback(async (targetBarcode: string) => {
    const [fav, shoppingItems] = await Promise.all([
      isProductFavorite(targetBarcode),
      getShoppingItems(),
    ]);
    setIsFavorite(fav);
    setIsInShoppingList(
      shoppingItems.some(
        (item) => item.barcode === targetBarcode && !item.checked
      )
    );
  }, []);

  const loadProduct = useCallback(
    async (forceRefresh = false) => {
      setIsLoading(true);
      const lookup = await lookupProductByBarcode(barcode, { forceRefresh });
      setResult(lookup);
      if (lookup.status === 'found') {
        await recordScanHistory(lookup.product.barcode).catch(() => {});
        await syncProductMeta(lookup.product.barcode).catch(() => {});
      }
      setIsLoading(false);
    },
    [barcode, syncProductMeta]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setIsLoading(true);

      lookupProductByBarcode(barcode, { forceRefresh: false }).then(
        async (lookup) => {
          if (!active) return;
          setResult(lookup);
          if (lookup.status === 'found') {
            await recordScanHistory(lookup.product.barcode).catch(() => {});
            await syncProductMeta(lookup.product.barcode).catch(() => {});
          }
          if (active) setIsLoading(false);
        }
      );

      return () => {
        active = false;
      };
    }, [barcode, syncProductMeta])
  );

  const evaluation = useMemo(() => {
    if (result?.status !== 'found') return null;
    return evaluateProductForFamily(result.product, profiles, language);
  }, [result, profiles, language]);

  // Vibrazione tattile differenziata in base al verdetto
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

  const handleToggleFavorite = async (targetBarcode: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nextState = await toggleProductFavorite(targetBarcode);
    setIsFavorite(nextState);
  };

  const handleAddToShopping = async (
    targetBarcode: string,
    productName: string
  ) => {
    if (isInShoppingList) {
      Haptics.selectionAsync().catch(() => {});
      router.push('/shopping-list');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    await upsertShoppingItem({
      id: createLocalId('shop'),
      name: productName,
      barcode: targetBarcode,
      checked: false,
      updatedAt: new Date().toISOString(),
    });
    setIsInShoppingList(true);
  };

  const openOcrForProduct = (options?: {
    targetBarcode?: string;
    productName?: string;
    initialIngredients?: string;
  }) => {
    Haptics.selectionAsync().catch(() => {});
    router.push({
      pathname: '/label-ocr',
      params: {
        ...(options?.targetBarcode ? { barcode: options.targetBarcode } : {}),
        ...(options?.productName ? { productName: options.productName } : {}),
        ...(options?.initialIngredients
          ? { initialIngredients: options.initialIngredients }
          : {}),
      },
    });
  };

  const canRefreshFromOff =
    result?.status === 'found' && !isLocalOcrId(result.product.barcode);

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
            <Text
              style={[
                styles.backText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('backButton')}
            </Text>
          </Pressable>

          {canRefreshFromOff ? (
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
                  borderBottomColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons name="refresh" size={16} color={colors.primary} />
              <Text
                style={[
                  styles.refreshText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {t('productRefreshButton')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {isLoading ? (
          <BentoCard style={styles.loadingCard}>
            <OkiMascot size={78} mood="inspect" />
            <ActivityIndicator size="large" color={colors.primary} />
            <Text
              style={[
                styles.loadingText,
                { color: colors.textSecondary, fontFamily: fonts.semiBold },
              ]}
            >
              {t('productLoading')}
            </Text>
            <Text
              style={[
                styles.barcodeCode,
                { color: colors.textMuted, fontFamily: fonts.medium },
              ]}
            >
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

            const isOcrSource = product.source === 'ocr_manual';
            const isCacheSource = product.source === 'cache';
            const sourcePillBg = isCacheSource
              ? colors.accentSoft
              : colors.primarySoft;
            const sourcePillColor = isCacheSource
              ? colors.accent
              : colors.primary;
            const sourcePillTextColor = isCacheSource
              ? colors.accentText
              : colors.primary;
            const sourcePillIcon: React.ComponentProps<typeof Ionicons>['name'] =
              isOcrSource
                ? 'document-text-outline'
                : isCacheSource
                  ? 'cloud-offline-outline'
                  : 'globe-outline';
            const sourcePillLabel = isOcrSource
              ? t('productSourceOcr')
              : isCacheSource
                ? t('productSourceCache')
                : t('productSourceOnline');

            const shouldShowAlternatives =
              evaluation !== null &&
              evaluation.profiles.length > 0 &&
              evaluation.overallVerdict !== 'safe';

            const showOffTagsCard =
              !isOcrSource ||
              product.allergensTags.length > 0 ||
              product.tracesTags.length > 0;

            return (
              <>
                {/* Banner evidente in cima per prodotti verificati via OCR */}
                {isOcrSource ? (
                  <View
                    style={[
                      styles.ocrTopBanner,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <Ionicons
                      name="checkmark-done-circle"
                      size={22}
                      color={colors.primary}
                    />
                    <View style={styles.ocrTopBannerTextWrap}>
                      <Text
                        style={[
                          styles.ocrTopBannerTitle,
                          { color: colors.primary, fontFamily: fonts.bold },
                        ]}
                      >
                        {t('productOcrBannerTitle')}
                      </Text>
                      <Text
                        style={[
                          styles.ocrTopBannerSubtitle,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                          },
                        ]}
                      >
                        {t('productOcrBannerSubtitle')}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* 1. Verdetto Famiglia subito in alto */}
                {evaluation ? (
                  <FamilyVerdictSection
                    evaluation={evaluation}
                    onAddProfile={() => router.push('/profile-editor')}
                  />
                ) : null}

                {/* 2. Scheda Prodotto con foto, dettagli, Preferito e Lista spesa */}
                <BentoCard style={styles.heroCard}>
                  <View style={styles.sourceRow}>
                    <View
                      style={[
                        styles.sourcePill,
                        { backgroundColor: sourcePillBg },
                      ]}
                    >
                      <Ionicons
                        name={sourcePillIcon}
                        size={14}
                        color={sourcePillColor}
                      />
                      <Text
                        style={[
                          styles.sourcePillText,
                          {
                            color: sourcePillTextColor,
                            fontFamily: fonts.bold,
                          },
                        ]}
                      >
                        {sourcePillLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.productHeader}>
                    {product.imageUrl ? (
                      <Image
                        source={{ uri: product.imageUrl }}
                        contentFit={isOcrSource ? 'cover' : 'contain'}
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
                          name={
                            isOcrSource
                              ? 'document-text-outline'
                              : 'cube-outline'
                          }
                          size={30}
                          color={colors.textMuted}
                        />
                      </View>
                    )}

                    <View style={styles.productMeta}>
                      <Text
                        style={[
                          styles.productName,
                          { color: colors.text, fontFamily: fonts.displayBold },
                        ]}
                      >
                        {product.name}
                      </Text>
                      {product.brand ? (
                        <Text
                          style={[
                            styles.productBrand,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.semiBold,
                            },
                          ]}
                        >
                          {product.brand}
                          {product.quantity ? ` · ${product.quantity}` : ''}
                        </Text>
                      ) : null}
                      {!isLocalOcrId(product.barcode) ? (
                        <Text
                          style={[
                            styles.barcodeLabel,
                            { color: colors.textMuted, fontFamily: fonts.medium },
                          ]}
                        >
                          {t('productBarcodeLabel')}: {product.barcode}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Azioni rapide: Preferito + Lista spesa */}
                  <View style={styles.quickActionsRow}>
                    <Pressable
                      onPress={() => handleToggleFavorite(product.barcode)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isFavorite }}
                      style={[
                        styles.quickActionBtn,
                        {
                          backgroundColor: isFavorite
                            ? colors.dangerSoft
                            : colors.background,
                          borderColor: isFavorite
                            ? colors.dangerBorder
                            : colors.border,
                          borderBottomColor: isFavorite
                            ? colors.dangerBorder
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isFavorite ? 'heart' : 'heart-outline'}
                        size={18}
                        color={isFavorite ? colors.danger : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.quickActionText,
                          {
                            color: isFavorite
                              ? colors.dangerText
                              : colors.text,
                            fontFamily: fonts.bold,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {isFavorite
                          ? t('productFavoriteSaved')
                          : t('productFavoriteAdd')}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        handleAddToShopping(product.barcode, product.name)
                      }
                      accessibilityRole="button"
                      accessibilityState={{ selected: isInShoppingList }}
                      style={[
                        styles.quickActionBtn,
                        {
                          backgroundColor: isInShoppingList
                            ? colors.safeSoft
                            : colors.background,
                          borderColor: isInShoppingList
                            ? colors.safeBorder
                            : colors.border,
                          borderBottomColor: isInShoppingList
                            ? colors.safeBorder
                            : colors.borderStrong,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isInShoppingList ? 'cart' : 'cart-outline'}
                        size={18}
                        color={isInShoppingList ? colors.safe : colors.primary}
                      />
                      <Text
                        style={[
                          styles.quickActionText,
                          {
                            color: isInShoppingList
                              ? colors.safeText
                              : colors.primary,
                            fontFamily: fonts.bold,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {isInShoppingList
                          ? t('productAddedToShopping')
                          : t('productAddToShopping')}
                      </Text>
                    </Pressable>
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
                          {
                            color: colors.warningText,
                            fontFamily: fonts.semiBold,
                          },
                        ]}
                      >
                        {t('productOfflineFallback')}
                      </Text>
                    </View>
                  ) : null}
                </BentoCard>

                {/* 3. Alternative sicure (sotto la foto del prodotto, quando è Rosso o Giallo) */}
                {shouldShowAlternatives ? (
                  <SafeAlternativesSection
                    product={product}
                    profiles={profiles}
                    onSelectAlternative={(altBarcode) =>
                      router.push({
                        pathname: '/product',
                        params: { barcode: altBarcode },
                      })
                    }
                  />
                ) : null}

                {/* 4. Lista Ingredienti + accesso OCR */}
                <BentoCard style={styles.sectionCard}>
                  <View style={styles.ingredientsHeaderRow}>
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: colors.text, fontFamily: fonts.display },
                      ]}
                    >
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
                            { color: colors.textMuted, fontFamily: fonts.semiBold },
                          ]}
                        >
                          {originalLangLabel}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {product.hasIngredientsData && ingredientsText ? (
                    <>
                      <Text
                        style={[
                          styles.ingredientsText,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.regular,
                          },
                        ]}
                      >
                        {ingredientsText}
                      </Text>
                      <Pressable
                        onPress={() =>
                          openOcrForProduct({
                            targetBarcode: product.barcode,
                            productName: product.name,
                            initialIngredients: ingredientsText,
                          })
                        }
                        accessibilityRole="button"
                        style={[
                          styles.inlineOcrBtn,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                            borderBottomColor: colors.borderStrong,
                          },
                        ]}
                      >
                        <Ionicons
                          name="camera-outline"
                          size={17}
                          color={colors.primary}
                        />
                        <Text
                          style={[
                            styles.inlineOcrBtnText,
                            { color: colors.primary, fontFamily: fonts.bold },
                          ]}
                        >
                          {t('productOcrEditButton')}
                        </Text>
                      </Pressable>
                    </>
                  ) : (
                    <View style={styles.missingIngredientsWrap}>
                      <VerdictBadge
                        level="warning"
                        label={t('productIngredientsMissingTitle')}
                      />
                      <Text
                        style={[
                          styles.sectionBody,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                          },
                        ]}
                      >
                        {t('productIngredientsMissingBody')}
                      </Text>
                      <TactileButton
                        title={t('productOcrActionButton')}
                        subtitle={t('productOcrActionSubtitle')}
                        icon="camera-outline"
                        onPress={() =>
                          openOcrForProduct({
                            targetBarcode: product.barcode,
                            productName: product.name,
                          })
                        }
                      />
                    </View>
                  )}
                </BentoCard>

                {/* 5. Tag Allergeni & Tracce tradotti nella lingua dell'app */}
                {showOffTagsCard ? (
                  <BentoCard style={styles.sectionCard}>
                    <Text
                      style={[
                        styles.sectionTitle,
                        { color: colors.text, fontFamily: fonts.display },
                      ]}
                    >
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
                                {
                                  color: colors.dangerText,
                                  fontFamily: fonts.semiBold,
                                },
                              ]}
                            >
                              {translateOffTag(tag, language)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text
                        style={[
                          styles.mutedText,
                          { color: colors.textMuted, fontFamily: fonts.medium },
                        ]}
                      >
                        {t('productNoneDeclared')}
                      </Text>
                    )}

                    <Text
                      style={[
                        styles.sectionTitle,
                        styles.spacedTitle,
                        { color: colors.text, fontFamily: fonts.display },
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
                                {
                                  color: colors.warningText,
                                  fontFamily: fonts.semiBold,
                                },
                              ]}
                            >
                              {translateOffTag(tag, language)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <Text
                        style={[
                          styles.mutedText,
                          { color: colors.textMuted, fontFamily: fonts.medium },
                        ]}
                      >
                        {t('productNoneDeclared')}
                      </Text>
                    )}
                  </BentoCard>
                ) : null}

                {/* Attribuzione Open Food Facts ODbL */}
                {!isOcrSource ? (
                  <Text
                    style={[
                      styles.attributionText,
                      { color: colors.textMuted, fontFamily: fonts.regular },
                    ]}
                  >
                    {t('productOffAttribution')}
                  </Text>
                ) : null}
              </>
            );
          })()
        ) : result?.status === 'not_found' ? (
          <BentoCard style={styles.stateCard}>
            <View style={styles.stateMascotRow}>
              <OkiMascot size={70} mood="inspect" />
            </View>
            <VerdictBadge level="warning" label={t('productNotFoundTitle')} />
            <Text
              style={[
                styles.barcodeCode,
                { color: colors.textMuted, fontFamily: fonts.semiBold },
              ]}
            >
              {t('productBarcodeLabel')}: {result.barcode}
            </Text>
            <Text
              style={[
                styles.stateBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('productNotFoundBody')}
            </Text>
            <TactileButton
              title={t('productOcrActionButton')}
              subtitle={t('productOcrActionSubtitle')}
              icon="camera-outline"
              onPress={() =>
                openOcrForProduct({ targetBarcode: result.barcode })
              }
            />
          </BentoCard>
        ) : (
          <BentoCard style={styles.stateCard}>
            <View style={styles.stateMascotRow}>
              <OkiMascot size={70} mood="careful" />
            </View>
            <VerdictBadge
              level="warning"
              label={t('productNetworkErrorTitle')}
            />
            <Text
              style={[
                styles.stateBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('productNetworkErrorBody')}
            </Text>
            <TactileButton
              title={t('productRetryButton')}
              icon="refresh-outline"
              onPress={() => loadProduct(true)}
            />
            <Pressable
              onPress={() =>
                openOcrForProduct({ targetBarcode: barcode || undefined })
              }
              accessibilityRole="button"
              style={[
                styles.inlineOcrBtn,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  borderBottomColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons
                name="create-outline"
                size={18}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.inlineOcrBtnText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {t('ocrTypeManuallyButton')}
              </Text>
            </Pressable>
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
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  refreshText: {
    fontSize: 13,
  },
  ocrTopBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  ocrTopBannerTextWrap: {
    flex: 1,
    gap: 2,
  },
  ocrTopBannerTitle: {
    fontSize: 15,
  },
  ocrTopBannerSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  loadingCard: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  loadingText: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  stateCard: {
    gap: spacing.md,
    alignItems: 'stretch',
  },
  stateMascotRow: {
    alignItems: 'center',
  },
  stateBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  barcodeCode: {
    fontSize: 13,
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
    fontSize: 21,
    lineHeight: 26,
  },
  productBrand: {
    fontSize: 14,
  },
  barcodeLabel: {
    fontSize: 12,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickActionBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
  },
  quickActionText: {
    fontSize: 13,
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
  },
  sectionTitle: {
    fontSize: 17,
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
    gap: spacing.md,
  },
  inlineOcrBtn: {
    marginTop: spacing.xs,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  inlineOcrBtnText: {
    fontSize: 14,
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
