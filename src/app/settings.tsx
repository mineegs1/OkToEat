import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import {
  Alert,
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
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { useLanguage } from '@/i18n/LanguageContext';
import { type Language } from '@/i18n/translations';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, type ThemePreference } from '@/theme/tokens';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, fonts, preference, setPreference } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { profiles, wipeAllData } = useFamily();

  const isIt = language === 'it';

  const donationUrl = process.env.EXPO_PUBLIC_DONATION_URL?.trim() || '';
  const appBaseUrl = (process.env.EXPO_PUBLIC_APP_URL?.trim() || '').replace(
    /\/+$/,
    ''
  );
  const privacyUrl =
    Platform.OS === 'web'
      ? '/privacy.html'
      : appBaseUrl
        ? `${appBaseUrl}/privacy.html`
        : '';

  const openExternalUrl = (url: string) => {
    if (!url) return;
    Haptics.selectionAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    Linking.openURL(url).catch(() => {});
  };

  const themeOptions: {
    value: ThemePreference;
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
  }[] = [
    { value: 'light', label: t('themeLight'), icon: 'sunny-outline' },
    { value: 'dark', label: t('themeDark'), icon: 'moon-outline' },
    { value: 'system', label: t('themeSystem'), icon: 'phone-portrait-outline' },
  ];

  const languageOptions: { value: Language; label: string }[] = [
    { value: 'it', label: 'Italiano' },
    { value: 'en', label: 'English' },
  ];

  const profilesCountText =
    profiles.length === 0
      ? t('homeProfilesCountEmpty')
      : profiles.length === 1
        ? t('homeProfilesSingle')
        : `${profiles.length} ${t('homeProfilesPlural')}`;

  const performWipe = async () => {
    await wipeAllData();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {}
    );
  };

  const handleWipeAllData = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(
        `${t('wipeDataConfirmTitle')}\n\n${t('wipeDataConfirmBody')}`
      );
      if (confirmed) {
        performWipe().catch(() => {});
      }
      return;
    }

    Alert.alert(t('wipeDataConfirmTitle'), t('wipeDataConfirmBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('wipeDataConfirmAction'),
        style: 'destructive',
        onPress: () => {
          performWipe().catch(() => {});
        },
      },
    ]);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text
            style={[
              styles.title,
              { color: colors.text, fontFamily: fonts.displayBold },
            ]}
          >
            {isIt ? 'Impostazioni' : 'Settings'}
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {isIt
              ? 'Personalizza aspetto, lingua, profili famiglia e privacy.'
              : 'Customize appearance, language, family profiles, and privacy.'}
          </Text>
        </View>

        {/* Tema e Lingua */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {t('preferencesTitle')}
          </Text>

          <Text
            style={[
              styles.controlLabel,
              { color: colors.textSecondary, fontFamily: fonts.semiBold },
            ]}
          >
            {t('themeLabel')}
          </Text>
          <View
            style={[
              styles.segmentRow,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            {themeOptions.map((option) => {
              const selected = preference === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setPreference(option.value);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.segmentButton,
                    selected && {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Ionicons
                    name={option.icon}
                    size={15}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: selected ? colors.primary : colors.textSecondary,
                        fontFamily: selected ? fonts.bold : fonts.medium,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              styles.controlLabel,
              styles.controlLabelSpaced,
              { color: colors.textSecondary, fontFamily: fonts.semiBold },
            ]}
          >
            {t('languageLabel')}
          </Text>
          <View
            style={[
              styles.segmentRow,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            {languageOptions.map((option) => {
              const selected = language === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setLanguage(option.value);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.segmentButton,
                    selected && {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderStrong,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: selected ? colors.primary : colors.textSecondary,
                        fontFamily: selected ? fonts.bold : fonts.medium,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </BentoCard>

        {/* Gestione profili famiglia */}
        <BentoCard
          onPress={() => router.push('/profiles')}
          accessibilityLabel={`${t('bentoProfilesTitle')}. ${profilesCountText}`}
          style={styles.sectionCard}
        >
          <View style={styles.profilesTop}>
            <View
              style={[
                styles.miniIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="people" size={20} color={colors.primary} />
            </View>
            <View style={styles.profilesMeta}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: fonts.display },
                ]}
              >
                {t('bentoProfilesTitle')}
              </Text>
              <Text
                style={[
                  styles.metaText,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                {profilesCountText}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </View>

          {profiles.length > 0 ? (
            <View style={styles.avatarsRow}>
              {profiles.slice(0, 5).map((profile) => (
                <View key={profile.id} style={styles.avatarChip}>
                  <ProfileAvatar
                    name={profile.name}
                    avatarColor={profile.avatarColor}
                    avatarUri={profile.avatarUri}
                    size={26}
                    borderColor={colors.border}
                  />
                  <Text
                    style={[
                      styles.avatarChipName,
                      { color: colors.text, fontFamily: fonts.semiBold },
                    ]}
                    numberOfLines={1}
                  >
                    {profile.name}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </BentoCard>

        {/* Guida iniziale */}
        <BentoCard style={styles.sectionCard}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push({
                pathname: '/onboarding',
                params: { replay: '1' },
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={`${t('homeReplayIntroButton')}. ${t('homeReplayIntroHint')}`}
            style={[
              styles.replayRow,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.replayIconWrap,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="sparkles" size={18} color={colors.primary} />
            </View>
            <View style={styles.replayTextWrap}>
              <Text
                style={[
                  styles.replayTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {t('homeReplayIntroButton')}
              </Text>
              <Text
                style={[
                  styles.replayHint,
                  { color: colors.textSecondary, fontFamily: fonts.regular },
                ]}
              >
                {t('homeReplayIntroHint')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>
        </BentoCard>

        {/* Supporta OkToEat (Donazioni volontarie PayPal) */}
        {donationUrl ? (
          <BentoCard style={styles.sectionCard}>
            <View style={styles.profilesTop}>
              <View
                style={[
                  styles.miniIcon,
                  { backgroundColor: colors.accentSoft },
                ]}
              >
                <Ionicons name="heart" size={20} color={colors.accent} />
              </View>
              <View style={styles.profilesMeta}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text, fontFamily: fonts.display },
                  ]}
                >
                  {isIt ? 'Supporta OkToEat' : 'Support OkToEat'}
                </Text>
                <Text
                  style={[
                    styles.metaText,
                    { color: colors.textSecondary, fontFamily: fonts.medium },
                  ]}
                >
                  {isIt
                    ? '100% gratuita e senza pubblicità'
                    : '100% free and ad-free'}
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.privacyText,
                { color: colors.textSecondary, fontFamily: fonts.regular },
              ]}
            >
              {isIt
                ? 'Se OkToEat ti aiuta ogni giorno, puoi offrire un caffè con PayPal per sostenere lo sviluppo e i server del progetto.'
                : 'If OkToEat helps you every day, you can buy me a coffee via PayPal to support development and server costs.'}
            </Text>

            <Pressable
              onPress={() => openExternalUrl(donationUrl)}
              accessibilityRole="button"
              style={[
                styles.supportButton,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons name="heart-outline" size={18} color={colors.primary} />
              <Text
                style={[
                  styles.supportButtonText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Supporta con PayPal' : 'Support via PayPal'}
              </Text>
              <Ionicons
                name="open-outline"
                size={15}
                color={colors.primary}
              />
            </Pressable>
          </BentoCard>
        ) : null}

        {/* Privacy e Cancellazione GDPR */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {t('privacySectionTitle')}
          </Text>
          <Text
            style={[
              styles.privacyText,
              { color: colors.textSecondary, fontFamily: fonts.regular },
            ]}
          >
            {t('privacyConsentActive')}
          </Text>

          {privacyUrl ? (
            <Pressable
              onPress={() => openExternalUrl(privacyUrl)}
              accessibilityRole="button"
              style={[
                styles.policyButton,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={18}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.policyButtonText,
                  { color: colors.text, fontFamily: fonts.semiBold },
                ]}
              >
                {isIt ? 'Leggi la Privacy Policy' : 'Read Privacy Policy'}
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleWipeAllData}
            accessibilityRole="button"
            style={[
              styles.wipeButton,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: colors.dangerBorder,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={18} color={colors.danger} />
            <Text
              style={[
                styles.wipeButtonText,
                { color: colors.dangerText, fontFamily: fonts.bold },
              ]}
            >
              {t('wipeDataButton')}
            </Text>
          </Pressable>
        </BentoCard>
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
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    gap: 4,
    paddingTop: spacing.xs,
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
  },
  controlLabel: {
    fontSize: 13,
  },
  controlLabelSpaced: {
    marginTop: spacing.xs,
  },
  segmentRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: spacing.xs,
  },
  segmentText: {
    fontSize: 13,
  },
  profilesTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  miniIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilesMeta: {
    flex: 1,
    gap: 2,
  },
  metaText: {
    fontSize: 13,
  },
  avatarsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  avatarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 135,
  },
  avatarChipName: {
    fontSize: 13,
    flexShrink: 1,
  },
  replayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  replayIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayTextWrap: {
    flex: 1,
    gap: 2,
  },
  replayTitle: {
    fontSize: 14,
  },
  replayHint: {
    fontSize: 12,
  },
  supportButton: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  supportButtonText: {
    fontSize: 14,
  },
  policyButton: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  policyButtonText: {
    flex: 1,
    fontSize: 14,
  },
  privacyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  wipeButton: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  wipeButtonText: {
    fontSize: 14,
  },
});
