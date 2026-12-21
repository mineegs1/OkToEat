import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { RecipePhoto } from '@/components/RecipePhoto';
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import { getCatalogAllergen } from '@/data/allergensCatalog';
import {
  evaluateRecipeForFamily,
  getRecipeCategoryLabel,
} from '@/data/recipesCatalog';
import { upsertShoppingItemsBatch } from '@/db/database';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  getCachedUnifiedRecipe,
  resolveUnifiedRecipeById,
  type UnifiedRecipe,
} from '@/services/recipeHub';
import { buildGialloZafferanoSearchUrl } from '@/services/recipePhotos';
import { createLocalId, useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type CatalogAllergenId } from '@/types/profile';
import { type ShoppingItem } from '@/types/shopping';

export default function RecipeDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  const isIt = language === 'it';
  const recipeId = typeof params.id === 'string' ? params.id : '';
  const cachedRecipe = recipeId
    ? (getCachedUnifiedRecipe(recipeId) ?? null)
    : null;

  const [resolved, setResolved] = useState<{
    id: string;
    recipe: UnifiedRecipe | null;
    done: boolean;
  }>({ id: '', recipe: null, done: false });
  const [addedToShopping, setAddedToShopping] = useState(false);

  useEffect(() => {
    if (!recipeId || cachedRecipe) return;
    let active = true;

    resolveUnifiedRecipeById(recipeId)
      .then((found) => {
        if (active) {
          setResolved({ id: recipeId, recipe: found, done: true });
        }
      })
      .catch(() => {
        if (active) {
          setResolved({ id: recipeId, recipe: null, done: true });
        }
      });

    return () => {
      active = false;
    };
  }, [recipeId, cachedRecipe]);

  const recipe =
    cachedRecipe ?? (resolved.id === recipeId ? resolved.recipe : null);
  const isLoadingRecipe = Boolean(
    recipeId && !cachedRecipe && (resolved.id !== recipeId || !resolved.done)
  );

  const evaluation = useMemo(() => {
    if (!recipe) return null;
    return evaluateRecipeForFamily(recipe, profiles, language);
  }, [recipe, profiles, language]);

  const conflictingAllergenIds = useMemo(() => {
    const set = new Set<CatalogAllergenId>();
    if (!evaluation) return set;
    for (const verdict of evaluation.perProfile) {
      for (const id of verdict.matchedAllergenIds) {
        set.add(id);
      }
    }
    return set;
  }, [evaluation]);

  const relevantSubstitutions = useMemo(() => {
    if (!recipe?.substitutions) return [];
    if (conflictingAllergenIds.size === 0) return recipe.substitutions;
    return recipe.substitutions.filter((sub) =>
      conflictingAllergenIds.has(sub.allergenId)
    );
  }, [recipe, conflictingAllergenIds]);

  const handleAddIngredientsToShopping = async () => {
    if (!recipe) return;
    const now = new Date().toISOString();
    const items: ShoppingItem[] = recipe.ingredients.map((ing) => ({
      id: createLocalId('shop'),
      name: `${ing.name[language]} (${ing.quantity[language]})`,
      barcode: null,
      checked: false,
      updatedAt: now,
    }));

    await upsertShoppingItemsBatch(items);
    setAddedToShopping(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
  };

  const handleOpenExternalSource = () => {
    if (!recipe) return;
    Haptics.selectionAsync().catch(() => {});
    const url =
      recipe.sourceUrl || buildGialloZafferanoSearchUrl(recipe.title.it);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    Linking.openURL(url).catch(() => {});
  };

  if (isLoadingRecipe) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.notFoundContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text
            style={[
              styles.subtitle,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {isIt ? 'Caricamento ricetta...' : 'Loading recipe...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!recipe || !evaluation) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.notFoundContainer}>
          <OkiMascot size={64} mood="inspect" />
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: fonts.displayBold },
            ]}
          >
            {isIt ? 'Ricetta non trovata' : 'Recipe not found'}
          </Text>
          <TactileButton
            title={isIt ? 'Torna alle ricette' : 'Back to recipes'}
            icon="arrow-back"
            onPress={() => router.replace('/recipes' as Href)}
          />
        </View>
      </SafeAreaView>
    );
  }

  const overallLabel =
    profiles.length === 0
      ? isIt
        ? 'Crea un profilo per la verifica personalizzata'
        : 'Create a profile for personalized checks'
      : evaluation.overallLevel === 'safe'
        ? isIt
          ? 'Adatta a tutta la famiglia'
          : 'Safe for the whole family'
        : evaluation.overallLevel === 'warning'
          ? isIt
            ? 'Attenzione: possibili tracce'
            : 'Caution: possible traces'
          : isIt
            ? 'Contiene allergeni per uno o più profili'
            : 'Contains allergens for one or more profiles';

  const hasDirectSource = Boolean(recipe.sourceUrl);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Barra superiore */}
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/recipes' as Href);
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

        {/* Hero Ricetta con foto reale */}
        <BentoCard style={styles.heroCard}>
          <RecipePhoto
            recipeId={recipe.id}
            imageUrl={recipe.imageUrl}
            fallbackSearchTerm={recipe.title.en}
            icon={recipe.icon}
            accentColor={recipe.accentColor}
            height={216}
            categoryLabel={
              recipe.sourceName && recipe.sourceType !== 'supabase'
                ? recipe.sourceName
                : getRecipeCategoryLabel(recipe.category, language)
            }
            prepMinutes={recipe.prepMinutes}
          />

          <View style={styles.heroTitleWrap}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {recipe.title[language]}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {recipe.subtitle[language]}
            </Text>
          </View>

          <View style={styles.metricsRow}>
            <View
              style={[
                styles.metricPill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="time-outline" size={15} color={colors.primary} />
              <Text
                style={[
                  styles.metricText,
                  { color: colors.text, fontFamily: fonts.semiBold },
                ]}
              >
                {recipe.prepMinutes} min
              </Text>
            </View>
            <View
              style={[
                styles.metricPill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="people-outline"
                size={15}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.metricText,
                  { color: colors.text, fontFamily: fonts.semiBold },
                ]}
              >
                {recipe.servings} {isIt ? 'porzioni' : 'servings'}
              </Text>
            </View>
            <View
              style={[
                styles.metricPill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="list-outline"
                size={15}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.metricText,
                  { color: colors.text, fontFamily: fonts.semiBold },
                ]}
              >
                {recipe.ingredients.length}{' '}
                {isIt ? 'ingredienti' : 'ingredients'}
              </Text>
            </View>
          </View>
        </BentoCard>

        {/* Valutazione per profilo */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {isIt ? 'Compatibilità con i profili' : 'Profile compatibility'}
          </Text>

          <VerdictBadge
            level={profiles.length === 0 ? 'warning' : evaluation.overallLevel}
            label={overallLabel}
          />

          {profiles.length === 0 ? (
            <Pressable
              onPress={() => router.push('/profiles')}
              style={[
                styles.addProfileLink,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons name="person-add" size={16} color={colors.primary} />
              <Text
                style={[
                  styles.addProfileLinkText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Gestisci profili famiglia' : 'Manage family profiles'}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.profilesStack}>
              {evaluation.perProfile.map((verdict) => {
                const statusColor =
                  verdict.level === 'danger'
                    ? colors.dangerText
                    : verdict.level === 'warning'
                      ? colors.warningText
                      : colors.safeText;
                const statusBg =
                  verdict.level === 'danger'
                    ? colors.dangerSoft
                    : verdict.level === 'warning'
                      ? colors.warningSoft
                      : colors.safeSoft;
                const statusBorder =
                  verdict.level === 'danger'
                    ? colors.dangerBorder
                    : verdict.level === 'warning'
                      ? colors.warningBorder
                      : colors.safeBorder;

                const detailLine =
                  verdict.matchedAllergens.length > 0
                    ? `${isIt ? 'Contiene:' : 'Contains:'} ${verdict.matchedAllergens.join(', ')}`
                    : verdict.matchedTraces.length > 0
                      ? `${isIt ? 'Possibili tracce:' : 'Possible traces:'} ${verdict.matchedTraces.join(', ')}`
                      : isIt
                        ? 'Nessun allergene del profilo rilevato'
                        : 'No profile allergens detected';

                return (
                  <View
                    key={verdict.profile.id}
                    style={[
                      styles.profileVerdictRow,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: statusBorder,
                      },
                    ]}
                  >
                    <ProfileAvatar
                      name={verdict.profile.name}
                      avatarColor={verdict.profile.avatarColor}
                      avatarUri={verdict.profile.avatarUri}
                      size={36}
                      borderColor={colors.border}
                    />
                    <View style={styles.profileVerdictMeta}>
                      <Text
                        style={[
                          styles.profileName,
                          { color: colors.text, fontFamily: fonts.bold },
                        ]}
                      >
                        {verdict.profile.name}
                      </Text>
                      <Text
                        style={[
                          styles.profileDetail,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                          },
                        ]}
                      >
                        {detailLine}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusTag,
                        { backgroundColor: statusBg, borderColor: statusBorder },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusTagText,
                          { color: statusColor, fontFamily: fonts.bold },
                        ]}
                      >
                        {verdict.level === 'danger'
                          ? isIt
                            ? 'Evita'
                            : 'Avoid'
                          : verdict.level === 'warning'
                            ? isIt
                              ? 'Tracce'
                              : 'Traces'
                            : isIt
                              ? 'Adatta'
                              : 'Safe'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </BentoCard>

        {/* Consigli di sostituzione di Oki */}
        {relevantSubstitutions.length > 0 ? (
          <BentoCard style={styles.sectionCard}>
            <View style={styles.tipHeaderRow}>
              <OkiMascot size={36} mood="happy" />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: fonts.display },
                ]}
              >
                {isIt
                  ? 'Come adattarla in sicurezza'
                  : 'How to adapt it safely'}
              </Text>
            </View>
            <View style={styles.tipsStack}>
              {relevantSubstitutions.map((sub) => {
                const label =
                  getCatalogAllergen(sub.allergenId)?.labels[language] ??
                  sub.allergenId;
                return (
                  <View
                    key={sub.allergenId}
                    style={[
                      styles.tipBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tipAllergen,
                        { color: colors.primary, fontFamily: fonts.bold },
                      ]}
                    >
                      {label}
                    </Text>
                    <Text
                      style={[
                        styles.tipBody,
                        { color: colors.text, fontFamily: fonts.medium },
                      ]}
                    >
                      {sub.tip[language]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </BentoCard>
        ) : null}

        {/* Ingredienti */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {isIt ? 'Ingredienti' : 'Ingredients'}
          </Text>

          <View style={styles.ingredientsList}>
            {recipe.ingredients.map((ing, idx) => {
              const hasConflict = Boolean(
                ing.allergenIds?.some((id) => conflictingAllergenIds.has(id))
              );

              return (
                <View
                  key={`${ing.name.it}-${idx}`}
                  style={[
                    styles.ingredientRow,
                    {
                      borderBottomColor: colors.border,
                      backgroundColor: hasConflict
                        ? colors.dangerSoft
                        : 'transparent',
                    },
                    hasConflict && styles.ingredientRowAlert,
                  ]}
                >
                  <View style={styles.ingredientLeft}>
                    <Ionicons
                      name={
                        hasConflict
                          ? 'alert-circle'
                          : 'checkmark-circle-outline'
                      }
                      size={17}
                      color={hasConflict ? colors.danger : colors.accent}
                    />
                    <Text
                      style={[
                        styles.ingredientName,
                        {
                          color: hasConflict ? colors.dangerText : colors.text,
                          fontFamily: hasConflict ? fonts.bold : fonts.medium,
                        },
                      ]}
                    >
                      {ing.name[language]}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.ingredientQty,
                      {
                        color: hasConflict
                          ? colors.dangerText
                          : colors.textSecondary,
                        fontFamily: fonts.semiBold,
                      },
                    ]}
                  >
                    {ing.quantity[language]}
                  </Text>
                </View>
              );
            })}
          </View>

          <Pressable
            onPress={handleAddIngredientsToShopping}
            disabled={addedToShopping}
            accessibilityRole="button"
            style={[
              styles.addShoppingBtn,
              {
                backgroundColor: addedToShopping
                  ? colors.safeSoft
                  : colors.primarySoft,
                borderColor: addedToShopping
                  ? colors.safeBorder
                  : colors.borderStrong,
              },
            ]}
          >
            <Ionicons
              name={addedToShopping ? 'checkmark-circle' : 'basket-outline'}
              size={18}
              color={addedToShopping ? colors.safe : colors.primary}
            />
            <Text
              style={[
                styles.addShoppingBtnText,
                {
                  color: addedToShopping ? colors.safeText : colors.primary,
                  fontFamily: fonts.bold,
                },
              ]}
            >
              {addedToShopping
                ? isIt
                  ? 'Ingredienti aggiunti alla Spesa'
                  : 'Ingredients added to Groceries'
                : isIt
                  ? 'Aggiungi tutti gli ingredienti alla Spesa'
                  : 'Add all ingredients to Groceries'}
            </Text>
          </Pressable>
        </BentoCard>

        {/* Procedimento */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {isIt ? 'Preparazione' : 'Directions'}
          </Text>

          <View style={styles.stepsStack}>
            {recipe.steps[language].map((step, index) => (
              <View key={index} style={styles.stepRow}>
                <View
                  style={[
                    styles.stepNumber,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.stepNumberText,
                      { color: colors.primary, fontFamily: fonts.bold },
                    ]}
                  >
                    {index + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepText,
                    { color: colors.text, fontFamily: fonts.regular },
                  ]}
                >
                  {step}
                </Text>
              </View>
            ))}
          </View>
        </BentoCard>

        {/* Link fonte originale o GialloZafferano */}
        <BentoCard
          onPress={handleOpenExternalSource}
          style={styles.gzCard}
        >
          <View style={styles.gzRow}>
            <View
              style={[styles.gzIconWrap, { backgroundColor: colors.warningSoft }]}
            >
              <Ionicons name="book-outline" size={20} color={colors.warning} />
            </View>
            <View style={styles.gzTextWrap}>
              <Text
                style={[
                  styles.gzTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {hasDirectSource
                  ? isIt
                    ? `Apri pagina originale (${recipe.sourceName ?? 'web'})`
                    : `Open original recipe (${recipe.sourceName ?? 'web'})`
                  : isIt
                    ? 'Vedi varianti su GialloZafferano'
                    : 'Explore versions on GialloZafferano'}
              </Text>
              <Text
                style={[
                  styles.gzSubtitle,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                {hasDirectSource
                  ? isIt
                    ? 'Consulta foto e note complete sul sito di origine'
                    : 'View full photos and notes on the original site'
                  : isIt
                    ? 'Apre la ricerca esterna per questo piatto'
                    : 'Opens external recipe search for this dish'}
              </Text>
            </View>
            <Ionicons
              name="open-outline"
              size={18}
              color={colors.textMuted}
            />
          </View>
        </BentoCard>

        {/* Nota sicurezza */}
        <View
          style={[
            styles.safetyBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons
            name="information-circle"
            size={18}
            color={colors.textSecondary}
            style={styles.safetyIcon}
          />
          <Text
            style={[
              styles.safetyText,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {isIt
              ? 'L’analisi automatica sulle ricette online/importate è un supporto rapido: verifica sempre ogni ingrediente e le etichette contro contaminazioni crociate.'
              : 'Automatic allergen analysis on online/imported recipes is a quick aid: always verify every ingredient and packaged label for cross-contamination.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  notFoundContainer: {
    flex: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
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
  },
  heroCard: {
    gap: spacing.md,
  },
  heroTitleWrap: {
    gap: 6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  metricText: {
    fontSize: 12,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
  },
  addProfileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  addProfileLinkText: {
    fontSize: 14,
  },
  profilesStack: {
    gap: spacing.sm,
  },
  profileVerdictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  profileVerdictMeta: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 14,
  },
  profileDetail: {
    fontSize: 12,
    lineHeight: 17,
  },
  statusTag: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusTagText: {
    fontSize: 12,
  },
  tipHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tipsStack: {
    gap: spacing.sm,
  },
  tipBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  tipAllergen: {
    fontSize: 13,
  },
  tipBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  ingredientsList: {
    gap: 4,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  ingredientRowAlert: {
    borderRadius: radius.sm,
    borderBottomWidth: 0,
    marginVertical: 2,
  },
  ingredientLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ingredientName: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
  ingredientQty: {
    fontSize: 13,
  },
  addShoppingBtn: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  addShoppingBtnText: {
    fontSize: 14,
  },
  stepsStack: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    fontSize: 13,
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  gzCard: {
    paddingVertical: spacing.md,
  },
  gzRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  gzIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gzTextWrap: {
    flex: 1,
    gap: 2,
  },
  gzTitle: {
    fontSize: 14,
  },
  gzSubtitle: {
    fontSize: 12,
  },
  safetyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  safetyIcon: {
    marginTop: 1,
  },
  safetyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
