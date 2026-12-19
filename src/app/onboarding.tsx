import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import {
  OnboardingIllustration,
  type OnboardingSlideVariant,
} from '@/components/OnboardingIllustration';
import {
  ProfileForm,
  type ProfileFormSubmitValues,
} from '@/components/ProfileForm';
import { TactileButton } from '@/components/TactileButton';
import { AVATAR_COLORS } from '@/data/allergensCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

type OnboardingPhase = 'slides' | 'gdpr' | 'profile';
type ExtendedSlideKey = OnboardingSlideVariant | 'recipes';

interface IntroSlide {
  key: ExtendedSlideKey;
  title: string;
  body: string;
  isSafetySlide?: boolean;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ replay?: string }>();
  const isReplay = params.replay === '1';

  const { width } = useWindowDimensions();
  const { colors, fonts } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { acceptGdpr, saveProfile } = useFamily();

  const [phase, setPhase] = useState<OnboardingPhase>('slides');
  const [slideIndex, setSlideIndex] = useState(0);
  const [healthChecked, setHealthChecked] = useState(false);
  const [safetyChecked, setSafetyChecked] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const flatListRef = useRef<FlatList<IntroSlide>>(null);
  const isIt = language === 'it';

  const slides = useMemo<IntroSlide[]>(
    () => [
      {
        key: 'scan',
        title: t('introSlide1Title'),
        body: t('introSlide1Body'),
      },
      {
        key: 'family',
        title: t('introSlide2Title'),
        body: t('introSlide2Body'),
      },
      {
        key: 'verdict',
        title: t('introSlide3Title'),
        body: t('introSlide3Body'),
      },
      {
        key: 'recipes',
        title: isIt
          ? 'Ricette sicure su misura'
          : 'Tailored safe recipes',
        body: isIt
          ? 'Filtra i piatti in base alle allergie, scopri subito se ogni ricetta è adatta ai tuoi profili e aggiungi gli ingredienti alla spesa.'
          : 'Filter dishes by allergies, see instantly whether each recipe fits your profiles, and add ingredients to your shopping list.',
      },
      {
        key: 'label',
        title: t('introSlide4Title'),
        body: t('introSlide4Body'),
        isSafetySlide: true,
      },
    ],
    [t, isIt]
  );

  const isLastSlide = slideIndex === slides.length - 1;

  const handleFinishSlides = () => {
    Haptics.selectionAsync().catch(() => {});
    if (isReplay) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
      return;
    }
    setPhase('gdpr');
  };

  const handleNextSlide = () => {
    Haptics.selectionAsync().catch(() => {});
    if (!isLastSlide) {
      const next = slideIndex + 1;
      setSlideIndex(next);
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
      return;
    }
    handleFinishSlides();
  };

  const handleScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    if (width <= 0) return;
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    const clamped = Math.max(0, Math.min(slides.length - 1, nextIndex));
    setSlideIndex(clamped);
  };

  const handleAcceptGdpr = async () => {
    if (!healthChecked || !safetyChecked) {
      setConsentError(t('gdprRequiredError'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      return;
    }

    setConsentError(null);
    await acceptGdpr();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setPhase('profile');
  };

  const handleCreateFirstProfile = async (values: ProfileFormSubmitValues) => {
    await saveProfile(values);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    router.replace('/');
  };

  // --- FASE A: 5 slide scorrevoli di presentazione ---
  if (phase === 'slides') {
    const illustrationWidth = Math.min(300, Math.max(230, width - 64));

    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.slidesTopBar}>
          <View style={styles.brandInline}>
            <OkiMascot
              size={34}
              mood="happy"
              showBadge
              badgeColor={colors.primary}
            />
            <Text
              style={[
                styles.brandName,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('appName')}
            </Text>
          </View>

          <View style={styles.slidesTopRight}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setLanguage(language === 'it' ? 'en' : 'it');
              }}
              accessibilityRole="button"
              accessibilityLabel={t('languageLabel')}
              style={[
                styles.langPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="language" size={15} color={colors.primary} />
              <Text
                style={[
                  styles.langPillText,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {language.toUpperCase()}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleFinishSlides}
              accessibilityRole="button"
              style={styles.skipButton}
            >
              <Text
                style={[
                  styles.skipButtonText,
                  { color: colors.textSecondary, fontFamily: fonts.bold },
                ]}
              >
                {t('introSkipButton')}
              </Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={flatListRef}
          data={slides}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          getItemLayout={(_data, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={[styles.slidePage, { width }]}>
              <View style={styles.slideIllustrationWrap}>
                {item.key === 'recipes' ? (
                  <View
                    style={[
                      styles.recipesIllustrationCard,
                      {
                        width: illustrationWidth,
                        backgroundColor: colors.surface,
                        borderColor: colors.borderStrong,
                      },
                    ]}
                  >
                    <View style={styles.recipesIllustHeader}>
                      <OkiMascot
                        size={54}
                        mood="happy"
                        showBadge
                        badgeColor={colors.primary}
                      />
                      <View
                        style={[
                          styles.recipesIllustBadge,
                          {
                            backgroundColor: colors.safeSoft,
                            borderColor: colors.safeBorder,
                          },
                        ]}
                      >
                        <Ionicons
                          name="checkmark-circle"
                          size={15}
                          color={colors.safe}
                        />
                        <Text
                          style={[
                            styles.recipesIllustBadgeText,
                            { color: colors.safeText, fontFamily: fonts.bold },
                          ]}
                        >
                          {isIt ? 'Adatta a tutti' : 'Safe for all'}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.recipesIllustRow,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name="restaurant"
                        size={18}
                        color={colors.primary}
                      />
                      <Text
                        style={[
                          styles.recipesIllustText,
                          { color: colors.text, fontFamily: fonts.bold },
                        ]}
                      >
                        {isIt
                          ? 'Bowl quinoa e avocado'
                          : 'Quinoa & avocado bowl'}
                      </Text>
                    </View>

                    <View style={styles.recipesIllustTags}>
                      <View
                        style={[
                          styles.recipesIllustTag,
                          { backgroundColor: colors.accentSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.recipesIllustTagText,
                            { color: colors.accent, fontFamily: fonts.bold },
                          ]}
                        >
                          {isIt ? 'Senza glutine' : 'Gluten-free'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.recipesIllustTag,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.recipesIllustTagText,
                            { color: colors.primary, fontFamily: fonts.bold },
                          ]}
                        >
                          {isIt ? 'Senza lattosio' : 'Lactose-free'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : (
                  <OnboardingIllustration
                    variant={item.key}
                    width={illustrationWidth}
                  />
                )}
              </View>

              <View style={styles.slideTextBlock}>
                <Text
                  style={[
                    styles.slideTitle,
                    { color: colors.text, fontFamily: fonts.displayBold },
                  ]}
                >
                  {item.title}
                </Text>

                {item.isSafetySlide ? (
                  <View
                    style={[
                      styles.safetySlideCard,
                      {
                        backgroundColor: colors.warningSoft,
                        borderColor: colors.warningBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="warning"
                      size={20}
                      color={colors.warning}
                      style={styles.safetySlideIcon}
                    />
                    <Text
                      style={[
                        styles.safetySlideBody,
                        {
                          color: colors.warningText,
                          fontFamily: fonts.semiBold,
                        },
                      ]}
                    >
                      {item.body}
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.slideBody,
                      {
                        color: colors.textSecondary,
                        fontFamily: fonts.medium,
                      },
                    ]}
                  >
                    {item.body}
                  </Text>
                )}
              </View>
            </View>
          )}
        />

        <View style={styles.slidesFooter}>
          <View
            style={styles.dotsRow}
            accessibilityLabel={`${slideIndex + 1} / ${slides.length}`}
          >
            {slides.map((slide, idx) => {
              const active = idx === slideIndex;
              return (
                <Pressable
                  key={slide.key}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSlideIndex(idx);
                    flatListRef.current?.scrollToIndex({
                      index: idx,
                      animated: true,
                    });
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={slide.title}
                  style={[
                    styles.dot,
                    {
                      width: active ? 28 : 9,
                      backgroundColor: active
                        ? colors.primary
                        : colors.borderStrong,
                    },
                  ]}
                />
              );
            })}
          </View>

          <TactileButton
            title={
              isLastSlide
                ? isReplay
                  ? t('introFinishReplayButton')
                  : t('introStartPrivacyButton')
                : t('introNextButton')
            }
            icon={
              isLastSlide
                ? isReplay
                  ? 'checkmark-circle-outline'
                  : 'shield-checkmark-outline'
                : 'arrow-forward'
            }
            onPress={handleNextSlide}
          />
        </View>
      </SafeAreaView>
    );
  }

  // --- FASE B (GDPR) e FASE C (Primo profilo) ---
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
          <View style={styles.topRow}>
            <View
              style={[
                styles.stepBadge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.stepBadgeText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {phase === 'gdpr'
                  ? t('onboardingStepBadge1')
                  : t('onboardingStepBadge2')}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setLanguage(language === 'it' ? 'en' : 'it');
              }}
              accessibilityRole="button"
              style={[
                styles.langPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="language" size={16} color={colors.primary} />
              <Text
                style={[
                  styles.langPillText,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {language.toUpperCase()}
              </Text>
            </Pressable>
          </View>

          {phase === 'gdpr' ? (
            <>
              <View style={styles.gdprHeaderRow}>
                <View
                  style={[
                    styles.gdprShieldBadge,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Ionicons
                    name="shield-checkmark"
                    size={28}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.header}>
                  <Text
                    style={[
                      styles.title,
                      { color: colors.text, fontFamily: fonts.displayBold },
                    ]}
                  >
                    {t('gdprTitle')}
                  </Text>
                  <Text
                    style={[
                      styles.subtitle,
                      { color: colors.textSecondary, fontFamily: fonts.medium },
                    ]}
                  >
                    {t('gdprSubtitle')}
                  </Text>
                </View>
              </View>

              <BentoCard
                style={[
                  styles.pointsCard,
                  { borderBottomColor: colors.borderStrong },
                ]}
              >
                <GdprPoint
                  icon="phone-portrait-outline"
                  iconBg={colors.primarySoft}
                  iconColor={colors.primary}
                  title={t('gdprPointLocalTitle')}
                  description={t('gdprPointLocalDesc')}
                />
                <GdprPoint
                  icon="trash-outline"
                  iconBg={colors.safeSoft}
                  iconColor={colors.safe}
                  title={t('gdprPointControlTitle')}
                  description={t('gdprPointControlDesc')}
                />
                <GdprPoint
                  icon="warning-outline"
                  iconBg={colors.warningSoft}
                  iconColor={colors.warning}
                  title={t('gdprPointSafetyTitle')}
                  description={t('gdprPointSafetyDesc')}
                />
              </BentoCard>

              <BentoCard
                style={[
                  styles.checksCard,
                  { borderBottomColor: colors.borderStrong },
                ]}
              >
                <ConsentCheckbox
                  checked={healthChecked}
                  label={t('gdprCheckboxHealth')}
                  onToggle={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setHealthChecked((prev) => !prev);
                    setConsentError(null);
                  }}
                />
                <ConsentCheckbox
                  checked={safetyChecked}
                  label={t('gdprCheckboxSafety')}
                  onToggle={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setSafetyChecked((prev) => !prev);
                    setConsentError(null);
                  }}
                />
                {consentError ? (
                  <View
                    style={[
                      styles.errorPill,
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
                        styles.errorText,
                        { color: colors.dangerText, fontFamily: fonts.bold },
                      ]}
                    >
                      {consentError}
                    </Text>
                  </View>
                ) : null}
              </BentoCard>

              <TactileButton
                title={t('gdprAcceptButton')}
                icon="shield-checkmark-outline"
                onPress={handleAcceptGdpr}
              />
            </>
          ) : (
            <>
              <View style={styles.profileHeaderRow}>
                <OkiMascot
                  size={56}
                  mood="family"
                  showBadge
                  badgeColor={colors.primary}
                />
                <View style={styles.header}>
                  <Text
                    style={[
                      styles.title,
                      { color: colors.text, fontFamily: fonts.displayBold },
                    ]}
                  >
                    {t('onboardingProfileTitle')}
                  </Text>
                  <Text
                    style={[
                      styles.subtitle,
                      { color: colors.textSecondary, fontFamily: fonts.medium },
                    ]}
                  >
                    {t('onboardingProfileSubtitle')}
                  </Text>
                </View>
              </View>

              <ProfileForm
                initialAvatarColor={AVATAR_COLORS[0]}
                submitLabel={t('onboardingFinishButton')}
                onSubmit={handleCreateFirstProfile}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function GdprPoint({
  icon,
  iconBg,
  iconColor,
  title,
  description,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconBg: string;
  iconColor: string;
  title: string;
  description: string;
}) {
  const { colors, fonts } = useTheme();
  return (
    <View style={styles.pointRow}>
      <View style={[styles.pointIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.pointTextWrap}>
        <Text
          style={[
            styles.pointTitle,
            { color: colors.text, fontFamily: fonts.bold },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.pointDesc,
            { color: colors.textSecondary, fontFamily: fonts.regular },
          ]}
        >
          {description}
        </Text>
      </View>
    </View>
  );
}

function ConsentCheckbox({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  const { colors, fonts } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={styles.checkboxRow}
    >
      <View
        style={[
          styles.checkboxBox,
          {
            backgroundColor: checked ? colors.primary : colors.background,
            borderColor: checked ? colors.primary : colors.borderStrong,
          },
        ]}
      >
        {checked ? (
          <Ionicons name="checkmark" size={16} color={colors.onPrimary} />
        ) : null}
      </View>
      <Text
        style={[
          styles.checkboxLabel,
          { color: colors.text, fontFamily: fonts.medium },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  slidesTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  brandInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandName: {
    fontSize: 20,
    letterSpacing: -0.3,
  },
  slidesTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  skipButtonText: {
    fontSize: 14,
  },
  slidePage: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xl,
  },
  slideIllustrationWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipesIllustrationCard: {
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    padding: spacing.lg,
    gap: spacing.md,
  },
  recipesIllustHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  recipesIllustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  recipesIllustBadgeText: {
    fontSize: 12,
  },
  recipesIllustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  recipesIllustText: {
    fontSize: 14,
  },
  recipesIllustTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  recipesIllustTag: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  recipesIllustTagText: {
    fontSize: 12,
  },
  slideTextBlock: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.md,
  },
  slideTitle: {
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  slideBody: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 340,
  },
  safetySlideCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    maxWidth: 360,
  },
  safetySlideIcon: {
    marginTop: 2,
  },
  safetySlideBody: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  slidesFooter: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 9,
    borderRadius: radius.full,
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
    gap: spacing.sm,
  },
  stepBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  stepBadgeText: {
    fontSize: 12,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  langPillText: {
    fontSize: 13,
  },
  gdprHeaderRow: {
    gap: spacing.md,
  },
  gdprShieldBadge: {
    width: 54,
    height: 54,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  header: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  pointsCard: {
    gap: spacing.lg,
    borderBottomWidth: 3,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  pointIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointTextWrap: {
    flex: 1,
    gap: 3,
  },
  pointTitle: {
    fontSize: 15,
  },
  pointDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  checksCard: {
    gap: spacing.md,
    borderBottomWidth: 3,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  errorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
  },
});
