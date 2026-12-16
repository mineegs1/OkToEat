import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { TactileButton } from '@/components/TactileButton';
import { getAllergenDisplayName } from '@/data/allergensCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

export default function ProfilesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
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
          <Text style={[styles.backText, { color: colors.primary }]}>
            {t('backButton')}
          </Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('profilesScreenTitle')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('profilesScreenSubtitle')}
          </Text>
        </View>

        {profiles.length === 0 ? (
          <BentoCard>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('homeProfilesCountEmpty')}
            </Text>
          </BentoCard>
        ) : (
          <View style={styles.list}>
            {profiles.map((profile) => {
              const count = profile.allergens.length;
              const countLabel =
                count === 0
                  ? t('noAllergensBadge')
                  : count === 1
                    ? t('allergenCountSingle')
                    : `${count} ${t('allergenCountPlural')}`;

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
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: profile.avatarColor },
                      ]}
                    >
                      <Text style={styles.avatarLetter}>
                        {profile.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.profileInfo}>
                      <Text style={[styles.profileName, { color: colors.text }]}>
                        {profile.name}
                      </Text>
                      <Text
                        style={[
                          styles.profileCount,
                          { color: colors.textSecondary },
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

                  {count > 0 ? (
                    <View style={styles.tagsWrap}>
                      {profile.allergens.map((item) => {
                        const tagBg =
                          item.severity === 'severe'
                            ? colors.dangerSoft
                            : item.severity === 'allergy'
                              ? colors.warningSoft
                              : colors.primarySoft;
                        const tagText =
                          item.severity === 'severe'
                            ? colors.dangerText
                            : item.severity === 'allergy'
                              ? colors.warningText
                              : colors.primary;

                        return (
                          <View
                            key={item.id}
                            style={[styles.tag, { backgroundColor: tagBg }]}
                          >
                            <Text style={[styles.tagText, { color: tagText }]}>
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
    fontWeight: '600',
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  emptyText: {
    fontSize: 15,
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
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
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
    fontWeight: '600',
  },
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
