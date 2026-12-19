import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import { getAllCachedProducts, getShoppingItems } from '@/db/database';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();
  const [cachedCount, setCachedCount] = useState(0);
  const [ocrCount, setOcrCount] = useState(0);
  const [shoppingTotal, setShoppingTotal] = useState(0);
  const [shoppingRemaining, setShoppingRemaining] = useState(0);

  const isIt = language === 'it';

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

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Intestazione con Oki */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <View
              style={[
                styles.brandPill,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.brandPillText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {t('appName')}
              </Text>
            </View>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('homeGreeting')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('tagline')}
            </Text>
          </View>

          <OkiMascot
            size={62}
            mood="happy"
            showBadge
            badgeColor={colors.primary}
          />
        </View>

        {/* Azione principale */}
        <TactileButton
          title={t('scanButton')}
          subtitle={t('scanSubtitle')}
          icon="barcode-outline"
          onPress={() => router.push('/scanner')}
        />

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
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {t('bentoProfilesTitle')}
              </Text>
              <Text
                style={[
                  styles.cardMeta,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                {profilesCountText}
              </Text>
            </View>
            <View
              style={[
                styles.managePill,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text
                style={[
                  styles.managePillText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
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

        {/* Scheda rapida Ricette sicure */}
        <BentoCard
          onPress={() => router.replace('/recipes' as Href)}
          accessibilityLabel={
            isIt
              ? 'Ricette su misura. Scopri piatti filtrati per i tuoi profili.'
              : 'Tailored recipes. Discover dishes filtered for your profiles.'
          }
          style={styles.recipesBannerCard}
        >
          <View style={styles.recipesBannerRow}>
            <View
              style={[styles.miniIcon, { backgroundColor: colors.safeSoft }]}
            >
              <Ionicons name="restaurant" size={20} color={colors.safe} />
            </View>
            <View style={styles.profilesBentoMeta}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Ricette sicure' : 'Safe recipes'}
              </Text>
              <Text
                style={[
                  styles.cardMeta,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                {isIt
                  ? 'Filtrate per allergie e verificate per ogni profilo'
                  : 'Filtered by allergies and verified per profile'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textMuted}
            />
          </View>
        </BentoCard>

        {/* Griglia Bento: Dispensa + Spesa */}
        <View style={styles.bentoGridRow}>
          <BentoCard
            onPress={() => router.replace('/catalog')}
            accessibilityLabel={`${isIt ? 'Dispensa' : 'Pantry'}. ${catalogSubtitleText}`}
            style={styles.bentoHalfCard}
          >
            <View
              style={[styles.miniIcon, { backgroundColor: colors.accentSoft }]}
            >
              <Ionicons name="archive" size={20} color={colors.accent} />
            </View>
            <View style={styles.bentoHalfBody}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Dispensa' : 'Pantry'}
              </Text>
              <Text
                style={[
                  styles.cardMeta,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
                numberOfLines={2}
              >
                {catalogSubtitleText}
              </Text>
            </View>
          </BentoCard>

          <BentoCard
            onPress={() => router.replace('/shopping-list')}
            accessibilityLabel={`${t('homeShoppingTitle')}. ${shoppingSubtitleText}`}
            style={styles.bentoHalfCard}
          >
            <View
              style={[styles.miniIcon, { backgroundColor: colors.warningSoft }]}
            >
              <Ionicons name="basket" size={20} color={colors.warning} />
            </View>
            <View style={styles.bentoHalfBody}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                {isIt ? 'Spesa' : 'Groceries'}
              </Text>
              <Text
                style={[
                  styles.cardMeta,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
                numberOfLines={2}
              >
                {shoppingSubtitleText}
              </Text>
            </View>
          </BentoCard>
        </View>

        {/* Scheda Anteprima Semaforo & Sicurezza */}
        <BentoCard style={styles.sectionCard}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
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
            <Text
              style={[
                styles.safetyText,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('safetyNotice')}
            </Text>
          </View>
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
  brandPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: radius.full,
    marginBottom: 2,
  },
  brandPillText: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 28,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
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
  recipesBannerCard: {
    paddingVertical: spacing.md,
  },
  recipesBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bentoGridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  bentoHalfCard: {
    flex: 1,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  bentoHalfBody: {
    gap: 4,
  },
  miniIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
  },
  cardMeta: {
    fontSize: 12,
    lineHeight: 17,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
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
});
