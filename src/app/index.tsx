import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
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
import { TactileButton } from '@/components/TactileButton';
import { VerdictBadge } from '@/components/VerdictBadge';
import { useLanguage } from '@/i18n/LanguageContext';
import { type Language } from '@/i18n/translations';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing, type ThemePreference } from '@/theme/tokens';

export default function HomeScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const themeOptions: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: t('themeSystem') },
    { value: 'light', label: t('themeLight') },
    { value: 'dark', label: t('themeDark') },
  ];

  const languageOptions: { value: Language; label: string }[] = [
    { value: 'it', label: 'Italiano' },
    { value: 'en', label: 'English' },
  ];

  const handleScanPress = () => {
    Alert.alert(t('scanComingSoonTitle'), t('scanComingSoonBody'));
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

        {/* Griglia Bento a 2 colonne */}
        <View style={styles.bentoRow}>
          <BentoCard style={styles.bentoHalf}>
            <View
              style={[
                styles.miniIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="people" size={20} color={colors.primary} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('bentoProfilesTitle')}
            </Text>
            <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
              {t('bentoProfilesValue')}
            </Text>
          </BentoCard>

          <BentoCard style={styles.bentoHalf}>
            <View
              style={[
                styles.miniIcon,
                { backgroundColor: colors.safeSoft },
              ]}
            >
              <Ionicons name="cloud-offline" size={20} color={colors.safe} />
            </View>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('bentoOfflineTitle')}
            </Text>
            <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
              {t('bentoOfflineValue')}
            </Text>
          </BentoCard>
        </View>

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
      </ScrollView>

      {/* Zona pollice in basso: pulsante grande per uso con una mano */}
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
          onPress={handleScanPress}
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
  bentoRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  bentoHalf: {
    flex: 1,
    gap: spacing.sm,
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
  bottomDock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
  },
});
