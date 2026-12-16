import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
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

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { acceptGdpr, saveProfile } = useFamily();

  const [step, setStep] = useState<1 | 2>(1);
  const [healthChecked, setHealthChecked] = useState(false);
  const [safetyChecked, setSafetyChecked] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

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
    setStep(2);
  };

  const handleCreateFirstProfile = async (values: ProfileFormSubmitValues) => {
    await saveProfile(values);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    router.replace('/');
  };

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
          {/* Barra superiore: badge passo + switch lingua rapido */}
          <View style={styles.topRow}>
            <View
              style={[
                styles.stepBadge,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
                {step === 1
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
              <Text style={[styles.langPillText, { color: colors.text }]}>
                {language.toUpperCase()}
              </Text>
            </Pressable>
          </View>

          {step === 1 ? (
            <>
              <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {t('gdprTitle')}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {t('gdprSubtitle')}
                </Text>
              </View>

              <BentoCard style={styles.pointsCard}>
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

              <BentoCard style={styles.checksCard}>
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
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    {consentError}
                  </Text>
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
              <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {t('onboardingProfileTitle')}
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  {t('onboardingProfileSubtitle')}
                </Text>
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
  const { colors } = useTheme();
  return (
    <View style={styles.pointRow}>
      <View style={[styles.pointIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.pointTextWrap}>
        <Text style={[styles.pointTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.pointDesc, { color: colors.textSecondary }]}>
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
  const { colors } = useTheme();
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
            borderColor: checked ? colors.primary : colors.border,
          },
        ]}
      >
        {checked ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
      </View>
      <Text style={[styles.checkboxLabel, { color: colors.text }]}>{label}</Text>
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
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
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
    fontWeight: '700',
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
  pointsCard: {
    gap: spacing.lg,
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
    fontWeight: '700',
  },
  pointDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  checksCard: {
    gap: spacing.md,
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
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
