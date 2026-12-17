import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TactileButton } from '@/components/TactileButton';
import { getAllergenDisplayName } from '@/data/allergensCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

export default function ProfilesScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const { profiles } = useFamily();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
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

        <View style={styles.headerRow}>
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('profilesScreenTitle')}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('profilesScreenSubtitle')}
            </Text>
          </View>
          <OkiMascot
            size={54}
            mood="family"
            showBadge
            badgeColor={colors.primary}
          />
        </View>

        {profiles.length === 0 ? (
          <BentoCard style={styles.emptyCard}>
            <OkiMascot size={76} mood="family" />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontFamily: fonts.display },
              ]}
            >
              {t('familyVerdictNoProfilesTitle')}
            </Text>
            <Text
              style={[
                styles.emptyBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('familyVerdictNoProfilesBody')}
            </Text>
          </BentoCard>
        ) : (
          <View style={styles.list}>
            {profiles.map((profile) => {
              const countLabel =
                profile.allergens.length === 0
                  ? t('noAllergensBadge')
                  : profile.allergens.length === 1
                    ? t('allergenCountSingle')
                    : `${profile.allergens.length} ${t('allergenCountPlural')}`;

              return (
                <BentoCard
                  key={profile.id}
                  onPress={() =>
                    router.push({
                      pathname: '/profile-editor',
                      params: { id: profile.id },
                    })
                  }
                  accessibilityLabel={`${profile.name}, ${countLabel}`}
                  style={styles.profileCard}
                >
                  <View style={styles.profileTop}>
                    <ProfileAvatar
                      name={profile.name}
                      avatarColor={profile.avatarColor}
                      avatarUri={profile.avatarUri}
                      size={48}
                      borderColor={colors.borderStrong}
                    />
                    <View style={styles.profileMeta}>
                      <Text
                        style={[
                          styles.profileName,
                          { color: colors.text, fontFamily: fonts.bold },
                        ]}
                      >
                        {profile.name}
                      </Text>
                      <Text
                        style={[
                          styles.profileCount,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                          },
                        ]}
                      >
                        {countLabel}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>

                  {profile.allergens.length > 0 ? (
                    <View style={styles.tagsWrap}>
                      {profile.allergens.map((item) => {
                        const bg =
                          item.severity === 'severe'
                            ? colors.dangerSoft
                            : item.severity === 'allergy'
                              ? colors.warningSoft
                              : colors.primarySoft;
                        const fg =
                          item.severity === 'severe'
                            ? colors.dangerText
                            : item.severity === 'allergy'
                              ? colors.warningText
                              : colors.primary;

                        return (
                          <View
                            key={item.id}
                            style={[styles.tag, { backgroundColor: bg }]}
                          >
                            <Text
                              style={[
                                styles.tagText,
                                { color: fg, fontFamily: fonts.semiBold },
                              ]}
                            >
                              {getAllergenDisplayName(item, language)}
                              {item.avoidTraces ? ` · ${t('tracesTag')}` : ''}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </BentoCard>
              );
            })}
          </View>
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
          title={t('addProfileButton')}
          icon="person-add-outline"
          onPress={() => router.push('/profile-editor')}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  header: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  emptyTitle: {
    fontSize: 18,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  list: {
    gap: spacing.md,
  },
  profileCard: {
    gap: spacing.md,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileMeta: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 17,
  },
  profileCount: {
    fontSize: 13,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  tagText: {
    fontSize: 12,
  },
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
