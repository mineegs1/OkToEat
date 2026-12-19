import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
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
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { getCatalogAllergen } from '@/data/allergensCatalog';
import {
    evaluateRecipeForFamily,
    getRecipeCategoryLabel,
    RECIPE_FILTER_ALLERGENS,
    RECIPES_CATALOG,
    type RecipeCategory,
    type RecipeFamilyEvaluation,
} from '@/data/recipesCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type CatalogAllergenId } from '@/types/profile';

const CATEGORIES: (RecipeCategory | 'all')[] = [
  'all',
  'breakfast',
  'first',
  'second',
  'quick',
  'dessert',
];

export default function RecipesScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language } = useLanguage();
  const { profiles } = useFamily();

  const isIt = language === 'it';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    RecipeCategory | 'all'
  >('all');
  const [onlySafeForSelection, setOnlySafeForSelection] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(
    null
  );
  const [excludedAllergens, setExcludedAllergens] = useState<
    CatalogAllergenId[]
  >([]);

  const activeProfiles = useMemo(() => {
    if (!selectedProfileId) return profiles;
    const found = profiles.filter((p) => p.id === selectedProfileId);
    return found.length > 0 ? found : profiles;
  }, [profiles, selectedProfileId]);

  const toggleExcludedAllergen = (id: CatalogAllergenId) => {
    Haptics.selectionAsync().catch(() => {});
    setExcludedAllergens((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const evaluatedRecipes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return RECIPES_CATALOG.map((recipe) => ({
      recipe,
      evaluation: evaluateRecipeForFamily(recipe, activeProfiles, language),
    })).filter(({ recipe, evaluation }) => {
      if (
        selectedCategory !== 'all' &&
        recipe.category !== selectedCategory
      ) {
        return false;
      }

      if (onlySafeForSelection && activeProfiles.length > 0) {
        if (evaluation.overallLevel === 'danger') {
          return false;
        }
      }

      for (const allergenId of excludedAllergens) {
        if (recipe.allergens.includes(allergenId)) {
          return false;
        }
      }

      if (normalizedQuery) {
        const haystack = [
          recipe.title[language],
          recipe.subtitle[language],
          ...recipe.ingredients.map((ing) => ing.name[language]),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });
  }, [
    activeProfiles,
    excludedAllergens,
    language,
    onlySafeForSelection,
    query,
    selectedCategory,
  ]);

  const getBadgeProps = (evaluation: RecipeFamilyEvaluation) => {
    if (activeProfiles.length === 0) {
      return {
        bg: colors.primarySoft,
        border: colors.border,
        textColor: colors.primary,
        icon: 'person-add-outline' as const,
        label: isIt ? 'Aggiungi un profilo' : 'Add a profile',
      };
    }

    if (evaluation.overallLevel === 'safe') {
      return {
        bg: colors.safeSoft,
        border: colors.safeBorder,
        textColor: colors.safeText,
        icon: 'checkmark-circle' as const,
        label:
          activeProfiles.length === 1
            ? isIt
              ? `Adatta a ${activeProfiles[0].name}`
              : `Safe for ${activeProfiles[0].name}`
            : isIt
              ? 'Adatta a tutta la famiglia'
              : 'Safe for the whole family',
      };
    }

    if (evaluation.overallLevel === 'warning') {
      return {
        bg: colors.warningSoft,
        border: colors.warningBorder,
        textColor: colors.warningText,
        icon: 'warning' as const,
        label: isIt ? 'Attenzione possibili tracce' : 'Check possible traces',
      };
    }

    const blockedNames = evaluation.perProfile
      .filter((p) => p.level === 'danger')
      .map((p) => p.profile.name);

    return {
      bg: colors.dangerSoft,
      border: colors.dangerBorder,
      textColor: colors.dangerText,
      icon: 'close-circle' as const,
      label: isIt
        ? `Non adatta a ${blockedNames.join(', ')}`
        : `Not suitable for ${blockedNames.join(', ')}`,
    };
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {isIt ? 'Ricette' : 'Recipes'}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {isIt
                ? 'Filtra per intolleranze e verifica subito se ogni piatto è adatto ai tuoi profili.'
                : 'Filter by intolerances and check instantly if each dish fits your profiles.'}
            </Text>
          </View>
          <OkiMascot
            size={52}
            mood="happy"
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
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={
              isIt
                ? 'Cerca ricetta o ingrediente...'
                : 'Search recipe or ingredient...'
            }
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              { color: colors.text, fontFamily: fonts.medium },
            ]}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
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

        {/* Filtro rapido per profilo e sicurezza */}
        {profiles.length > 0 ? (
          <View style={styles.filterGroup}>
            <View style={styles.safeToggleRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setOnlySafeForSelection((prev) => !prev);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: onlySafeForSelection }}
                style={[
                  styles.safeToggleChip,
                  {
                    backgroundColor: onlySafeForSelection
                      ? colors.safeSoft
                      : colors.surface,
                    borderColor: onlySafeForSelection
                      ? colors.safeBorder
                      : colors.borderStrong,
                  },
                ]}
              >
                <Ionicons
                  name={
                    onlySafeForSelection
                      ? 'shield-checkmark'
                      : 'shield-checkmark-outline'
                  }
                  size={17}
                  color={
                    onlySafeForSelection ? colors.safe : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.safeToggleText,
                    {
                      color: onlySafeForSelection
                        ? colors.safeText
                        : colors.text,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {isIt
                    ? 'Solo adatte ai profili selezionati'
                    : 'Only suitable for selected profiles'}
                </Text>
              </Pressable>
            </View>

            {profiles.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSelectedProfileId(null);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        selectedProfileId === null
                          ? colors.primarySoft
                          : colors.surface,
                      borderColor:
                        selectedProfileId === null
                          ? colors.primary
                          : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="people"
                    size={15}
                    color={
                      selectedProfileId === null
                        ? colors.primary
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          selectedProfileId === null
                            ? colors.primary
                            : colors.textSecondary,
                        fontFamily:
                          selectedProfileId === null
                            ? fonts.bold
                            : fonts.medium,
                      },
                    ]}
                  >
                    {isIt ? 'Tutti i profili' : 'All profiles'}
                  </Text>
                </Pressable>

                {profiles.map((profile) => {
                  const selected = selectedProfileId === profile.id;
                  return (
                    <Pressable
                      key={profile.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSelectedProfileId(selected ? null : profile.id);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected
                            ? colors.primarySoft
                            : colors.surface,
                          borderColor: selected
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      <ProfileAvatar
                        name={profile.name}
                        avatarColor={profile.avatarColor}
                        avatarUri={profile.avatarUri}
                        size={18}
                        borderColor={colors.border}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: selected
                              ? colors.primary
                              : colors.textSecondary,
                            fontFamily: selected ? fonts.bold : fonts.medium,
                          },
                        ]}
                      >
                        {profile.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        ) : null}

        {/* Filtro "Senza..." per intolleranza/allergia */}
        <View style={styles.filterGroup}>
          <Text
            style={[
              styles.filterLabel,
              { color: colors.textSecondary, fontFamily: fonts.semiBold },
            ]}
          >
            {isIt
              ? 'Escludi allergeni / intolleranze'
              : 'Exclude allergens / intolerances'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {RECIPE_FILTER_ALLERGENS.map((allergenId) => {
              const item = getCatalogAllergen(allergenId);
              if (!item) return null;
              const selected = excludedAllergens.includes(allergenId);
              const shortLabel = item.labels[language].split(' (')[0];

              return (
                <Pressable
                  key={allergenId}
                  onPress={() => toggleExcludedAllergen(allergenId)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  {selected ? (
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color={colors.accent}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: selected ? colors.accent : colors.textSecondary,
                        fontFamily: selected ? fonts.bold : fonts.medium,
                      },
                    ]}
                  >
                    {isIt ? `Senza ${shortLabel}` : `${shortLabel}-free`}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Categorie piatto */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((category) => {
            const selected = selectedCategory === category;
            const label =
              category === 'all'
                ? isIt
                  ? 'Tutte'
                  : 'All'
                : getRecipeCategoryLabel(category, language);

            return (
              <Pressable
                key={category}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedCategory(category);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: selected
                      ? colors.primary
                      : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    {
                      color: selected ? colors.onPrimary : colors.textSecondary,
                      fontFamily: selected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Lista ricette */}
        {evaluatedRecipes.length === 0 ? (
          <BentoCard style={styles.emptyCard}>
            <OkiMascot size={56} mood="inspect" />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontFamily: fonts.display },
              ]}
            >
              {isIt ? 'Nessuna ricetta trovata' : 'No matching recipes'}
            </Text>
            <Text
              style={[
                styles.emptyBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {isIt
                ? 'Prova a rimuovere uno dei filtri o a cercare un altro ingrediente.'
                : 'Try clearing a filter or searching for another ingredient.'}
            </Text>
            <Pressable
              onPress={() => {
                setQuery('');
                setSelectedCategory('all');
                setOnlySafeForSelection(false);
                setExcludedAllergens([]);
                setSelectedProfileId(null);
              }}
              style={[
                styles.resetButton,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.resetButtonText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Ripristina filtri' : 'Reset filters'}
              </Text>
            </Pressable>
          </BentoCard>
        ) : (
          <View style={styles.recipesList}>
            {evaluatedRecipes.map(({ recipe, evaluation }) => {
              const badge = getBadgeProps(evaluation);
              return (
                <BentoCard
                  key={recipe.id}
                  onPress={() =>
                    router.push({
                      pathname: '/recipe',
                      params: { id: recipe.id },
                    } as unknown as Href)
                  }

                  accessibilityLabel={`${recipe.title[language]}. ${badge.label}`}
                  style={styles.recipeCard}
                >
                  <View style={styles.recipeTopRow}>
                    <View
                      style={[
                        styles.recipeIconWrap,
                        { backgroundColor: `${recipe.accentColor}1A` },
                      ]}
                    >
                      <Ionicons
                        name={recipe.icon}
                        size={22}
                        color={recipe.accentColor}
                      />
                    </View>
                    <View style={styles.recipeHeaderMeta}>
                      <Text
                        style={[
                          styles.recipeTitle,
                          { color: colors.text, fontFamily: fonts.display },
                        ]}
                      >
                        {recipe.title[language]}
                      </Text>
                      <View style={styles.metaInlineRow}>
                        <Text
                          style={[
                            styles.metaText,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.semiBold,
                            },
                          ]}
                        >
                          {getRecipeCategoryLabel(recipe.category, language)}
                        </Text>
                        <Text style={{ color: colors.textMuted }}>·</Text>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color={colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.metaText,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.medium,
                            },
                          ]}
                        >
                          {recipe.prepMinutes} min
                        </Text>
                        <Text style={{ color: colors.textMuted }}>·</Text>
                        <Text
                          style={[
                            styles.metaText,
                            {
                              color: colors.textSecondary,
                              fontFamily: fonts.medium,
                            },
                          ]}
                        >
                          {recipe.servings} {isIt ? 'porz.' : 'serv.'}
                        </Text>
                      </View>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  </View>

                  <Text
                    style={[
                      styles.recipeSubtitle,
                      { color: colors.textSecondary, fontFamily: fonts.regular },
                    ]}
                    numberOfLines={2}
                  >
                    {recipe.subtitle[language]}
                  </Text>

                  <View
                    style={[
                      styles.verdictPill,
                      {
                        backgroundColor: badge.bg,
                        borderColor: badge.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={badge.icon}
                      size={15}
                      color={badge.textColor}
                    />
                    <Text
                      style={[
                        styles.verdictPillText,
                        { color: badge.textColor, fontFamily: fonts.bold },
                      ]}
                      numberOfLines={1}
                    >
                      {badge.label}
                    </Text>
                  </View>
                </BentoCard>
              );
            })}
          </View>
        )}
      </ScrollView>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  headerTextWrap: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  searchBox: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  filterGroup: {
    gap: spacing.xs,
  },
  filterLabel: {
    fontSize: 12,
  },
  safeToggleRow: {
    flexDirection: 'row',
  },
  safeToggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  safeToggleText: {
    fontSize: 13,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
  },
  categoryPill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: 13,
  },
  recipesList: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  recipeCard: {
    gap: spacing.sm,
  },
  recipeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  recipeIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipeHeaderMeta: {
    flex: 1,
    gap: 3,
  },
  recipeTitle: {
    fontSize: 16,
    lineHeight: 21,
  },
  metaInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 12,
  },
  recipeSubtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  verdictPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  verdictPillText: {
    fontSize: 12,
    flexShrink: 1,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
  },
  emptyBody: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  resetButton: {
    marginTop: spacing.xs,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  resetButtonText: {
    fontSize: 13,
  },
});
