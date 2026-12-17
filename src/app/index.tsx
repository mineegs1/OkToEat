import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import { getAllCachedProducts, getShoppingItems } from '@/db/database';
import { useLanguage } from '@/i18n/LanguageContext';
import { type Language } from '@/i18n/translations';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, type ThemePreference } from '@/theme/tokens';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, preference, setPreference } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { profiles, wipeAllData } = useFamily();
  const [cachedCount, setCachedCount] = useState(0);
  const [ocrCount, setOcrCount] = useState(0);
  const [shoppingTotal, setShoppingTotal] = useState(0);
  const [shoppingRemaining, setShoppingRemaining] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getAllCachedProducts(), getShoppingItems()])
        .then(([items, shopping]) => {
          if (active) {
            setCachedCount(items.length);
            setOcrCount(
              items.filter((item) => item.source === 'ocr_manual').length
            );
            setShoppingTotal(shopping.length);
            setShoppingRemaining(
              shopping.filter((item) => !item.checked).length
            );
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: t('themeSystem') },
    { value: 'light', label: t('themeLight') },
    { value: 'dark', label: t('themeDark') },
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

  const offlineCountBase =
    cachedCount === 0
      ? t('homeOfflineCountEmpty')
      : cachedCount === 1
        ? t('homeOfflineCountSingle')
        : `${cachedCount} ${t('homeOfflineCountPlural')}`;

  const ocrSuffix =
    ocrCount === 0
      ? ''
      : ocrCount === 1
        ? ` · ${t('homeCatalogOcrSingle')}`
        : ` · ${ocrCount} ${t('homeCatalogOcrPlural')}`;

  const catalogSubtitleText = `${offlineCountBase}${ocrSuffix}`;

  const shoppingSubtitleText =
    shoppingTotal === 0
      ? t('homeShoppingEmpty')
      : shoppingRemaining === 0
        ? t('homeShoppingAllDone')
        : shoppingRemaining === 1
          ? t('homeShoppingSingle')
          : `${shoppingRemaining} ${t('homeShoppingPlural')}`;

  const handleWipeAllData = () => {
    Alert.alert(t('wipeDataConfirmTitle'), t('wipeDataConfirmBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('wipeDataConfirmAction'),
        style: 'destructive',
        onPress: async () => {
          await wipeAllData();
          setCachedCount(0);
          setOcrCount(0);
          setShoppingTotal(0);
          setShoppingRemaining(0);
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning
          ).catch(() => {});
        },
      },
    ]);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Intestazione */}
        <View style={styles.header}>
          <View
            style={[
              styles.brandPill,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
            <Text style={[styles.brandPillText, { color: colors.primary }]}>
              {t('appName')}
            </Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('homeGreeting')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('tagline')}
          </Text>
        </View>

        {/* Scheda Bento Principale: Profili famiglia */}
        <BentoCard
          onPress={() => router.push('/profiles')}
          accessibilityLabel={`${t('bentoProfilesTitle')}. ${profilesCountText}`}
          style={styles.profilesBentoCard}
        >
          <View style={styles.profilesBentoTop}>
            <View
              style={[
                styles.miniIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="people" size={20} color={colors.primary} />
            </View>
            <View style={styles.profilesBentoMeta}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('bentoProfilesTitle')}
              </Text>
              <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
                {profilesCountText}
              </Text>
            </View>
            <View
              style={[
                styles.managePill,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={[styles.managePillText, { color: colors.primary }]}>
                {t('homeProfilesManage')}
              </Text>
            </View>
          </View>

          {profiles.length > 0 ? (
            <View style={styles.avatarsRow}>
              {profiles.slice(0, 5).map((profile) => (
                <View key={profile.id} style={styles.avatarChip}>
                  <ProfileAvatar
                    name={profile.name}
                    avatarColor={profile.avatarColor}
                    avatarUri={profile.avatarUri}
                    size={28}
                    borderColor={colors.border}
                  />
                  <Text
                    style={[styles.avatarChipName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {profile.name}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </BentoCard>

        {/* Scheda Interattiva: Lista della spesa */}
        <BentoCard
          onPress={() => router.push('/shopping-list')}
          accessibilityLabel={`${t('homeShoppingTitle')}. ${shoppingSubtitleText}`}
          style={styles.offlineCard}
        >
          <View
            style={[styles.miniIcon, { backgroundColor: colors.warningSoft }]}
          >
            <Ionicons name="cart" size={20} color={colors.warning} />
          </View>
          <View style={styles.profilesBentoMeta}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('homeShoppingTitle')}
            </Text>
            <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
              {shoppingSubtitleText}
            </Text>
          </View>
          <View
            style={[
              styles.managePill,
              { backgroundColor: colors.warningSoft },
            ]}
          >
            <Text
              style={[styles.managePillText, { color: colors.warningText }]}
            >
              {t('homeCatalogOpen')}
            </Text>
          </View>
        </BentoCard>

        {/* Scheda Interattiva: Catalogo personale e offline */}
        <BentoCard
          onPress={() => router.push('/catalog')}
          accessibilityLabel={`${t('homeCatalogTitle')}. ${catalogSubtitleText}`}
          style={styles.offlineCard}
        >
          <View style={[styles.miniIcon, { backgroundColor: colors.safeSoft }]}>
            <Ionicons name="albums" size={20} color={colors.safe} />
          </View>
          <View style={styles.profilesBentoMeta}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('homeCatalogTitle')}
            </Text>
            <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
              {catalogSubtitleText}
            </Text>
          </View>
          <View
            style={[styles.managePill, { backgroundColor: colors.safeSoft }]}
          >
            <Text style={[styles.managePillText, { color: colors.safeText }]}>
              {t('homeCatalogOpen')}
            </Text>
          </View>
        </BentoCard>

        {/* Scheda Anteprima Semaforo & Sicurezza */}
        <BentoCard style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('bentoVerdictTitle')}
          </Text>
          <View style={styles.badgesStack}>
            <VerdictBadge level="danger" label={t('verdictDanger')} />
            <VerdictBadge level="warning" label={t('verdictWarning')} />
            <VerdictBadge level="safe" label={t('verdictSafe')} />
          </View>
          <View
            style={[
              styles.safetyBox,
              {
                backgroundColor: colors.surfaceElevated,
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
            <Text style={[styles.safetyText, { color: colors.textSecondary }]}>
              {t('safetyNotice')}
            </Text>
          </View>
        </BentoCard>

        {/* Scheda Preferenze: Tema & Lingua */}
        <BentoCard style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('preferencesTitle')}
          </Text>

          <Text style={[styles.controlLabel, { color: colors.textSecondary }]}>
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
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: selected ? colors.primary : colors.textSecondary,
                        fontWeight: selected ? '700' : '500',
                      },
                    ]}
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
              { color: colors.textSecondary },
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
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: selected ? colors.primary : colors.textSecondary,
                        fontWeight: selected ? '700' : '500',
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

        {/* Scheda Privacy e Cancellazione GDPR */}
        <BentoCard style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('privacySectionTitle')}
          </Text>
          <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
            {t('privacyConsentActive')}
          </Text>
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
            <Text style={[styles.wipeButtonText, { color: colors.dangerText }]}>
              {t('wipeDataButton')}
            </Text>
          </Pressable>
        </BentoCard>
      </ScrollView>

      {/* Zona pollice in basso */}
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
          title={t('scanButton')}
          subtitle={t('scanSubtitle')}
          icon="barcode-outline"
          onPress={() => router.push('/scanner')}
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
  header: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  brandPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    marginBottom: spacing.xs,
  },
  brandPillText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  profilesBentoCard: {
    gap: spacing.md,
  },
  profilesBentoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profilesBentoMeta: {
    flex: 1,
    gap: 2,
  },
  managePill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
  },
  managePillText: {
    fontSize: 13,
    fontWeight: '700',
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
    fontWeight: '600',
    flexShrink: 1,
  },
  offlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  miniIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardMeta: {
    fontSize: 13,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  badgesStack: {
    gap: spacing.sm,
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
    fontSize: 13,
    lineHeight: 19,
  },
  controlLabel: {
    fontSize: 13,
    fontWeight: '600',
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: spacing.sm,
  },
  segmentText: {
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
    fontWeight: '700',
  },
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
