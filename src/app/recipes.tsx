import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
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
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { RecipePhoto } from '@/components/RecipePhoto';
import { TactileButton } from '@/components/TactileButton';
import { getCatalogAllergen } from '@/data/allergensCatalog';
import {
  evaluateRecipeForFamily,
  getRecipeCategoryLabel,
  RECIPE_FILTER_ALLERGENS,
  type RecipeCategory,
  type RecipeFamilyEvaluation,
} from '@/data/recipesCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  browseOnlineCategory,
  buildImportedUnifiedRecipe,
  deleteImportedRecipe,
  importRecipeFromUrl,
  loadCachedCloudRecipes,
  loadCloudRecipes,
  loadImportedRecipes,
  ONLINE_EXPLORE_CATEGORIES,
  saveImportedRecipe,
  searchOnlineRecipes,
  type UnifiedRecipe,
} from '@/services/recipeHub';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type CatalogAllergenId } from '@/types/profile';

type RecipesTab = 'cloud' | 'online' | 'mine';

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

  // Tab attivo
  const [activeTab, setActiveTab] = useState<RecipesTab>('cloud');

  // Dati delle 3 fonti
  const [cloudRecipes, setCloudRecipes] = useState<UnifiedRecipe[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(true);

  const [onlineRecipes, setOnlineRecipes] = useState<UnifiedRecipe[]>([]);
  const [onlineLoadedOnce, setOnlineLoadedOnce] = useState(false);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [selectedOnlineCat, setSelectedOnlineCat] = useState<string>('Pasta');
  const [onlineQuery, setOnlineQuery] = useState('');

  const [importedRecipes, setImportedRecipes] = useState<UnifiedRecipe[]>([]);

  // Importatore da link / aggiunta manuale
  const [importMode, setImportMode] = useState<'url' | 'manual'>('url');
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const [manualTitle, setManualTitle] = useState('');
  const [manualIngredients, setManualIngredients] = useState('');
  const [manualSteps, setManualSteps] = useState('');

  // Filtri comuni (profili, sicurezza, allergeni, categoria cloud)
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

  // Carica ricette Supabase (con cache immediata) + ricette salvate dall'utente
  useFocusEffect(
    useCallback(() => {
      let active = true;

      loadCachedCloudRecipes()
        .then((cached) => {
          if (active && cached.length > 0) {
            setCloudRecipes(cached);
            setLoadingCloud(false);
          }
        })
        .catch(() => {});

      loadCloudRecipes()
        .then((fresh) => {
          if (active) {
            setCloudRecipes(fresh);
            setLoadingCloud(false);
          }
        })
        .catch(() => {
          if (active) setLoadingCloud(false);
        });

      loadImportedRecipes()
        .then((saved) => {
          if (active) setImportedRecipes(saved);
        })
        .catch(() => {});

      return () => {
        active = false;
      };
    }, [])
  );

  const fetchOnlineByCategory = useCallback(async (categoryId: string) => {
    setSelectedOnlineCat(categoryId);
    setLoadingOnline(true);
    try {
      const results = await browseOnlineCategory(categoryId);
      setOnlineRecipes(results);
      setOnlineLoadedOnce(true);
    } catch {
      setOnlineRecipes([]);
    } finally {
      setLoadingOnline(false);
    }
  }, []);

  const handleSearchOnline = useCallback(async () => {
    Haptics.selectionAsync().catch(() => {});
    setLoadingOnline(true);
    try {
      const results = await searchOnlineRecipes(onlineQuery);
      setOnlineRecipes(results);
      setOnlineLoadedOnce(true);
    } catch {
      setOnlineRecipes([]);
    } finally {
      setLoadingOnline(false);
    }
  }, [onlineQuery]);

  const handleSelectTab = (next: RecipesTab) => {
    Haptics.selectionAsync().catch(() => {});
    setActiveTab(next);
    if (next === 'online' && !onlineLoadedOnce && !loadingOnline) {
      void fetchOnlineByCategory(selectedOnlineCat);
    }
  };

  const handleImportFromUrl = async () => {
    const cleanUrl = importUrl.trim();
    if (!cleanUrl) {
      setImportError(
        isIt
          ? 'Incolla prima il link di una ricetta (es. da GialloZafferano).'
          : 'Paste a recipe URL first.'
      );
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportSuccess(null);

    try {
      const imported = await importRecipeFromUrl(cleanUrl);
      setImportedRecipes((prev) => [
        imported,
        ...prev.filter((item) => item.id !== imported.id),
      ]);
      setImportUrl('');
      setImportSuccess(
        isIt
          ? `Importata: ${imported.title.it}`
          : `Imported: ${imported.title.en}`
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      router.push({
        pathname: '/recipe',
        params: { id: imported.id },
      } as unknown as Href);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : isIt
            ? 'Impossibile importare da questo link.'
            : 'Could not import from this URL.'
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
    } finally {
      setImporting(false);
    }
  };

  const handleSaveManualRecipe = async () => {
    const title = manualTitle.trim();
    const ingredients = manualIngredients
      .split(/\r?\n|,/)
      .map((line) => line.trim())
      .filter(Boolean);
    const steps = manualSteps
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (!title || ingredients.length === 0) {
      setImportError(
        isIt
          ? 'Inserisci almeno il titolo e un ingrediente.'
          : 'Enter at least a title and one ingredient.'
      );
      return;
    }

    setImportError(null);
    const created = buildImportedUnifiedRecipe({
      title,
      ingredients,
      steps,
      sourceName: isIt ? 'Ricettario personale' : 'Personal cookbook',
    });

    const updated = await saveImportedRecipe(created);
    setImportedRecipes(updated);
    setManualTitle('');
    setManualIngredients('');
    setManualSteps('');
    setImportSuccess(
      isIt ? `Salvata: ${created.title.it}` : `Saved: ${created.title.en}`
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    router.push({
      pathname: '/recipe',
      params: { id: created.id },
    } as unknown as Href);
  };

  const handleDeleteImported = async (recipeId: string) => {
    Haptics.selectionAsync().catch(() => {});
    const updated = await deleteImportedRecipe(recipeId);
    setImportedRecipes(updated);
  };

  const handleOpenGialloZafferanoHome = () => {
    Haptics.selectionAsync().catch(() => {});
    const url = 'https://www.giallozafferano.it/';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    Linking.openURL(url).catch(() => {});
  };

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

  const sourceList = useMemo<UnifiedRecipe[]>(() => {
    if (activeTab === 'cloud') return cloudRecipes;
    if (activeTab === 'online') return onlineRecipes;
    return importedRecipes;
  }, [activeTab, cloudRecipes, onlineRecipes, importedRecipes]);

  const evaluatedRecipes = useMemo(() => {
    const normalizedQuery =
      activeTab === 'online' ? '' : query.trim().toLowerCase();

    return sourceList
      .map((recipe) => ({
        recipe,
        evaluation: evaluateRecipeForFamily(recipe, activeProfiles, language),
      }))
      .filter(({ recipe, evaluation }) => {
        if (
          activeTab === 'cloud' &&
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
    activeTab,
    excludedAllergens,
    language,
    onlySafeForSelection,
    query,
    selectedCategory,
    sourceList,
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

  const tabs: {
    id: RecipesTab;
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
  }[] = [
    {
      id: 'cloud',
      label: isIt ? 'Sicure Oki' : 'Curated',
      icon: 'shield-checkmark-outline',
    },
    {
      id: 'online',
      label: isIt ? 'Esplora 300+' : 'Explore 300+',
      icon: 'globe-outline',
    },
    {
      id: 'mine',
      label: isIt ? 'Importa / Mie' : 'Import / Mine',
      icon: 'link-outline',
    },
  ];

  const isLoadingCurrent =
    (activeTab === 'cloud' && loadingCloud) ||
    (activeTab === 'online' && loadingOnline);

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
                ? 'Catalogo cloud, 300+ piatti online e importazione da link con verifica allergeni.'
                : 'Cloud catalog, 300+ online dishes, and URL import with allergen verification.'}
            </Text>
          </View>
          <OkiMascot
            size={52}
            mood="happy"
            showBadge
            badgeColor={colors.primary}
          />
        </View>

        {/* Selettore 3 modalità */}
        <View
          style={[
            styles.segmentBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => handleSelectTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.segmentItem,
                  active && {
                    backgroundColor: colors.primary,
                  },
                ]}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? colors.onPrimary : colors.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={[
                    styles.segmentLabel,
                    {
                      color: active ? colors.onPrimary : colors.textSecondary,
                      fontFamily: active ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* BOX IMPORTA DA LINK / CREA RICETTA (solo nel tab "Importa / Mie") */}
        {activeTab === 'mine' ? (
          <BentoCard style={styles.importCard}>
            <View style={styles.importModeRow}>
              <Pressable
                onPress={() => {
                  setImportMode('url');
                  setImportError(null);
                }}
                style={[
                  styles.importModePill,
                  {
                    backgroundColor:
                      importMode === 'url'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      importMode === 'url' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="link"
                  size={15}
                  color={
                    importMode === 'url'
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.importModeText,
                    {
                      color:
                        importMode === 'url'
                          ? colors.primary
                          : colors.textSecondary,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {isIt ? 'Da link (GialloZafferano...)' : 'From link'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setImportMode('manual');
                  setImportError(null);
                }}
                style={[
                  styles.importModePill,
                  {
                    backgroundColor:
                      importMode === 'manual'
                        ? colors.primarySoft
                        : colors.surfaceElevated,
                    borderColor:
                      importMode === 'manual' ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={15}
                  color={
                    importMode === 'manual'
                      ? colors.primary
                      : colors.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.importModeText,
                    {
                      color:
                        importMode === 'manual'
                          ? colors.primary
                          : colors.textSecondary,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {isIt ? 'Scrivi / Incolla' : 'Write / Paste'}
                </Text>
              </Pressable>
            </View>

            {importMode === 'url' ? (
              <View style={styles.importForm}>
                <Text
                  style={[
                    styles.importHint,
                    { color: colors.textSecondary, fontFamily: fonts.medium },
                  ]}
                >
                  {isIt
                    ? 'Copia il link di una ricetta da GialloZafferano, Misya o qualsiasi blog: Oki importa foto, ingredienti e controlla gli allergeni per i tuoi profili.'
                    : 'Paste any recipe link: Oki imports the photo and ingredients and checks allergens against your profiles.'}
                </Text>

                <View
                  style={[
                    styles.searchBox,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Ionicons
                    name="globe-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={importUrl}
                    onChangeText={(val) => {
                      setImportUrl(val);
                      if (importError) setImportError(null);
                    }}
                    placeholder="https://ricette.giallozafferano.it/..."
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    returnKeyType="go"
                    onSubmitEditing={() => {
                      void handleImportFromUrl();
                    }}
                    style={[
                      styles.searchInput,
                      { color: colors.text, fontFamily: fonts.medium },
                    ]}
                  />
                  {importUrl.length > 0 ? (
                    <Pressable onPress={() => setImportUrl('')} hitSlop={8}>
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  ) : null}
                </View>

                <TactileButton
                  title={
                    importing
                      ? isIt
                        ? 'Importazione in corso...'
                        : 'Importing...'
                      : isIt
                        ? 'Importa e analizza allergeni'
                        : 'Import & check allergens'
                  }
                  icon="sparkles-outline"
                  onPress={() => {
                    if (!importing) {
                      void handleImportFromUrl();
                    }
                  }}
                />

                <Pressable
                  onPress={handleOpenGialloZafferanoHome}
                  style={styles.gzShortcutRow}
                >
                  <Ionicons
                    name="open-outline"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.gzShortcutText,
                      { color: colors.primary, fontFamily: fonts.bold },
                    ]}
                  >
                    {isIt
                      ? 'Apri GialloZafferano per copiare un link'
                      : 'Open GialloZafferano to copy a link'}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.importForm}>
                <TextInput
                  value={manualTitle}
                  onChangeText={setManualTitle}
                  placeholder={
                    isIt ? 'Titolo della ricetta' : 'Recipe title'
                  }
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.textField,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                      fontFamily: fonts.semiBold,
                    },
                  ]}
                />
                <TextInput
                  value={manualIngredients}
                  onChangeText={setManualIngredients}
                  placeholder={
                    isIt
                      ? 'Ingredienti (uno per riga o separati da virgola)\nEs: 200 g farina di riso\n2 uova\n100 ml latte di cocco'
                      : 'Ingredients (one per line or comma-separated)'
                  }
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                      fontFamily: fonts.medium,
                    },
                  ]}
                />
                <TextInput
                  value={manualSteps}
                  onChangeText={setManualSteps}
                  placeholder={
                    isIt
                      ? 'Procedimento (facoltativo, un passaggio per riga)'
                      : 'Directions (optional, one step per line)'
                  }
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.borderStrong,
                      color: colors.text,
                      fontFamily: fonts.medium,
                    },
                  ]}
                />
                <TactileButton
                  title={
                    isIt
                      ? 'Salva e controlla allergeni'
                      : 'Save & check allergens'
                  }
                  icon="checkmark-circle-outline"
                  onPress={() => {
                    void handleSaveManualRecipe();
                  }}
                />
              </View>
            )}

            {importError ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={17}
                  color={colors.danger}
                />
                <Text
                  style={[
                    styles.feedbackText,
                    { color: colors.dangerText, fontFamily: fonts.semiBold },

                  ]}
                >
                  {importError}
                </Text>
              </View>
            ) : null}

            {importSuccess ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: colors.safeSoft,
                    borderColor: colors.safeBorder,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={17}
                  color={colors.safe}
                />
                <Text
                  style={[
                    styles.feedbackText,
                    { color: colors.safeText, fontFamily: fonts.semiBold },
                  ]}
                >
                  {importSuccess}
                </Text>
              </View>
            ) : null}
          </BentoCard>
        ) : null}

        {/* Barra di ricerca */}
        {activeTab === 'online' ? (
          <View style={styles.onlineSearchRow}>
            <View
              style={[
                styles.searchBox,
                styles.onlineSearchInputWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                value={onlineQuery}
                onChangeText={setOnlineQuery}
                placeholder={
                  isIt
                    ? 'Cerca online (es. pasta, salmon, chicken, cake)...'
                    : 'Search online (e.g. pasta, salmon, chicken, cake)...'
                }
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
                onSubmitEditing={() => {
                  void handleSearchOnline();
                }}
                style={[
                  styles.searchInput,
                  { color: colors.text, fontFamily: fonts.medium },
                ]}
              />
              {onlineQuery.length > 0 ? (
                <Pressable onPress={() => setOnlineQuery('')} hitSlop={8}>
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={colors.textMuted}
                  />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                void handleSearchOnline();
              }}
              accessibilityRole="button"
              style={[
                styles.searchGoButton,
                { backgroundColor: colors.primary },
              ]}
            >
              <Ionicons name="search" size={19} color={colors.onPrimary} />
            </Pressable>
          </View>
        ) : (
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
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={colors.textMuted}
                />
              </Pressable>
            ) : null}
          </View>
        )}

        {/* Categorie Online (TheMealDB) */}
        {activeTab === 'online' ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {ONLINE_EXPLORE_CATEGORIES.map((cat) => {
              const selected = selectedOnlineCat === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    void fetchOnlineByCategory(cat.id);
                  }}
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
                        color: selected
                          ? colors.onPrimary
                          : colors.textSecondary,
                        fontFamily: selected ? fonts.bold : fonts.medium,
                      },
                    ]}
                  >
                    {isIt ? cat.labelIt : cat.labelEn}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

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

        {/* Categorie piatto (solo tab Cloud) */}
        {activeTab === 'cloud' ? (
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
                        color: selected
                          ? colors.onPrimary
                          : colors.textSecondary,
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
        ) : null}

        {/* Contenuto: caricamento, vuoto o lista */}
        {isLoadingCurrent ? (
          <BentoCard style={styles.emptyCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text
              style={[
                styles.emptyBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {activeTab === 'online'
                ? isIt
                  ? 'Caricamento ricette online e verifica allergeni...'
                  : 'Loading online recipes and checking allergens...'
                : isIt
                  ? 'Caricamento catalogo ricette...'
                  : 'Loading recipes catalog...'}
            </Text>
          </BentoCard>
        ) : evaluatedRecipes.length === 0 ? (
          <BentoCard style={styles.emptyCard}>
            <OkiMascot size={56} mood="inspect" />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontFamily: fonts.display },
              ]}
            >
              {activeTab === 'mine' && importedRecipes.length === 0
                ? isIt
                  ? 'Nessuna ricetta salvata ancora'
                  : 'No saved recipes yet'
                : isIt
                  ? 'Nessuna ricetta trovata'
                  : 'No matching recipes'}
            </Text>
            <Text
              style={[
                styles.emptyBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {activeTab === 'mine' && importedRecipes.length === 0
                ? isIt
                  ? 'Incolla un link di GialloZafferano qui sopra oppure scrivi una tua ricetta per verificarla con i profili.'
                  : 'Paste a recipe link above or write your own dish to verify it against your profiles.'
                : isIt
                  ? 'Prova a rimuovere uno dei filtri o a cercare un altro ingrediente.'
                  : 'Try clearing a filter or searching for another ingredient.'}
            </Text>
            {activeTab !== 'mine' || importedRecipes.length > 0 ? (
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
            ) : null}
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
                  <RecipePhoto
                    recipeId={recipe.id}
                    imageUrl={recipe.imageUrl}
                    fallbackSearchTerm={recipe.title.en}
                    icon={recipe.icon}
                    accentColor={recipe.accentColor}
                    height={158}
                    categoryLabel={
                      recipe.sourceName && recipe.sourceType === 'imported'
                        ? recipe.sourceName
                        : getRecipeCategoryLabel(recipe.category, language)
                    }
                    prepMinutes={recipe.prepMinutes}
                  />

                  <View style={styles.recipeTitleRow}>
                    <View style={styles.recipeHeaderMeta}>
                      <Text
                        style={[
                          styles.recipeTitle,
                          { color: colors.text, fontFamily: fonts.display },
                        ]}
                      >
                        {recipe.title[language]}
                      </Text>
                      <Text
                        style={[
                          styles.metaText,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                          },
                        ]}
                      >
                        {recipe.servings} {isIt ? 'porzioni' : 'servings'} ·{' '}
                        {recipe.ingredients.length}{' '}
                        {isIt ? 'ingredienti' : 'ingredients'}
                      </Text>
                    </View>
                    {recipe.sourceType === 'imported' ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          void handleDeleteImported(recipe.id);
                        }}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={isIt ? 'Elimina ricetta' : 'Delete recipe'}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color={colors.textMuted}
                        />
                      </Pressable>
                    ) : (
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                      />
                    )}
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
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  segmentLabel: {
    fontSize: 12,
  },
  importCard: {
    gap: spacing.md,
  },
  importModeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  importModePill: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
  },
  importModeText: {
    fontSize: 12,
  },
  importForm: {
    gap: spacing.sm,
  },
  importHint: {
    fontSize: 13,
    lineHeight: 19,
  },
  textField: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
  textArea: {
    minHeight: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    fontSize: 14,
    lineHeight: 20,
  },
  gzShortcutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  gzShortcutText: {
    fontSize: 13,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  onlineSearchRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
  },
  onlineSearchInputWrap: {
    flex: 1,
  },
  searchGoButton: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 14,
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
  recipeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  recipeHeaderMeta: {
    flex: 1,
    gap: 2,
  },
  recipeTitle: {
    fontSize: 17,
    lineHeight: 22,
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
