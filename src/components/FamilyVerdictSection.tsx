import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BentoCard } from '@/components/BentoCard';
import { VerdictBadge } from '@/components/VerdictBadge';
import { translateOffTag } from '@/engine/allergenDictionary';
import {
    type AllergenMatch,
    type FamilyEvaluationResult,
    type SafetyVerdict,
} from '@/engine/allergenEngine';
import { useLanguage } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface FamilyVerdictSectionProps {
  evaluation: FamilyEvaluationResult;
  onAddProfile: () => void;
}

export function FamilyVerdictSection({
  evaluation,
  onAddProfile,
}: FamilyVerdictSectionProps) {
  const { colors } = useTheme();
  const { language, t } = useLanguage();

  if (evaluation.profiles.length === 0) {
    return (
      <BentoCard style={styles.sectionCard}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('familyVerdictNoProfilesTitle')}
        </Text>
        <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
          {t('familyVerdictNoProfilesBody')}
        </Text>
        <Pressable
          onPress={onAddProfile}
          accessibilityRole="button"
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons
            name="person-add-outline"
            size={18}
            color={colors.onPrimary}
          />
          <Text style={[styles.addBtnText, { color: colors.onPrimary }]}>
            {t('familyVerdictAddProfile')}
          </Text>
        </Pressable>
      </BentoCard>
    );
  }

  const overallTitle =
    evaluation.overallVerdict === 'danger'
      ? t('overallDangerTitle')
      : evaluation.overallVerdict === 'warning'
        ? t('overallWarningTitle')
        : t('overallSafeTitle');

  const getProfileVerdictLabel = (verdict: SafetyVerdict) => {
    if (verdict === 'danger') return t('profileVerdictDanger');
    if (verdict === 'warning') return t('profileVerdictWarning');
    return t('profileVerdictSafe');
  };

  const formatMatchExplanation = (match: AllergenMatch): string => {
    const isTag =
      match.source === 'allergen_tag' || match.source === 'trace_tag';
    const displayTerm = isTag
      ? translateOffTag(match.matchedTerm, language)
      : match.matchedTerm;

    const prefix =
      match.source === 'ingredient_text'
        ? t('matchReasonIngredient')
        : match.source === 'allergen_tag'
          ? t('matchReasonTag')
          : match.source === 'trace_text'
            ? t('matchReasonTraceText')
            : match.source === 'lactose_free_residual'
              ? t('matchReasonLactoseResidual')
              : t('matchReasonTraceTag');

    return `${prefix} "${displayTerm}" → ${match.allergenLabel}`;
  };

  return (
    <BentoCard style={styles.sectionCard}>
      {/* Banner Riepilogo Famiglia */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {t('familyVerdictTitle')}
      </Text>

      <VerdictBadge level={evaluation.overallVerdict} label={overallTitle} />

      {/* Contatori rapidi */}
      <View style={styles.countersRow}>
        <View
          style={[
            styles.counterPill,
            {
              backgroundColor: colors.dangerSoft,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <Ionicons name="close-circle" size={16} color={colors.danger} />
          <Text style={[styles.counterText, { color: colors.dangerText }]}>
            {evaluation.counts.danger} {t('verdictCountDanger')}
          </Text>
        </View>

        <View
          style={[
            styles.counterPill,
            {
              backgroundColor: colors.warningSoft,
              borderColor: colors.warningBorder,
            },
          ]}
        >
          <Ionicons name="warning" size={16} color={colors.warning} />
          <Text style={[styles.counterText, { color: colors.warningText }]}>
            {evaluation.counts.warning} {t('verdictCountWarning')}
          </Text>
        </View>

        <View
          style={[
            styles.counterPill,
            {
              backgroundColor: colors.safeSoft,
              borderColor: colors.safeBorder,
            },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color={colors.safe} />
          <Text style={[styles.counterText, { color: colors.safeText }]}>
            {evaluation.counts.safe} {t('verdictCountSafe')}
          </Text>
        </View>
      </View>

      {/* Scheda dettagliata per ogni familiare */}
      <View style={styles.profilesList}>
        {evaluation.profiles.map((item) => {
          const borderAccent =
            item.verdict === 'danger'
              ? colors.dangerBorder
              : item.verdict === 'warning'
                ? colors.warningBorder
                : colors.safeBorder;

          const badgeBg =
            item.verdict === 'danger'
              ? colors.dangerSoft
              : item.verdict === 'warning'
                ? colors.warningSoft
                : colors.safeSoft;

          const badgeText =
            item.verdict === 'danger'
              ? colors.dangerText
              : item.verdict === 'warning'
                ? colors.warningText
                : colors.safeText;

          const badgeIcon: React.ComponentProps<typeof Ionicons>['name'] =
            item.verdict === 'danger'
              ? 'close-circle'
              : item.verdict === 'warning'
                ? 'warning'
                : 'checkmark-circle';

          const badgeIconColor =
            item.verdict === 'danger'
              ? colors.danger
              : item.verdict === 'warning'
                ? colors.warning
                : colors.safe;

          return (
            <View
              key={item.profileId}
              style={[
                styles.profileCard,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: borderAccent,
                },
              ]}
            >
              <View style={styles.profileHeader}>
                <View
                  style={[styles.avatar, { backgroundColor: item.avatarColor }]}
                >
                  <Text style={styles.avatarLetter}>
                    {item.profileName.charAt(0).toUpperCase()}
                  </Text>
                </View>

                <Text
                  style={[styles.profileName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.profileName}
                </Text>

                <View style={[styles.statusChip, { backgroundColor: badgeBg }]}>
                  <Ionicons
                    name={badgeIcon}
                    size={15}
                    color={badgeIconColor}
                  />
                  <Text style={[styles.statusChipText, { color: badgeText }]}>
                    {getProfileVerdictLabel(item.verdict)}
                  </Text>
                </View>
              </View>

              {/* Spiegazione dettagliata del motivo */}
              <View style={styles.reasonsWrap}>
                {item.matches.map((match) => {
                  const isDanger = match.level === 'danger';
                  return (
                    <View key={match.allergenId} style={styles.reasonRow}>
                      <Ionicons
                        name={isDanger ? 'alert-circle' : 'warning-outline'}
                        size={16}
                        color={isDanger ? colors.danger : colors.warning}
                        style={styles.reasonIcon}
                      />
                      <Text
                        style={[
                          styles.reasonText,
                          {
                            color: isDanger
                              ? colors.dangerText
                              : colors.warningText,
                          },
                        ]}
                      >
                        {formatMatchExplanation(match)}
                      </Text>
                    </View>
                  );
                })}

                {item.dataIncomplete && item.verdict !== 'danger' ? (
                  <View style={styles.reasonRow}>
                    <Ionicons
                      name="help-circle-outline"
                      size={16}
                      color={colors.warning}
                      style={styles.reasonIcon}
                    />
                    <Text
                      style={[
                        styles.reasonText,
                        { color: colors.warningText },
                      ]}
                    >
                      {t('profileReasonIncomplete')}
                    </Text>
                  </View>
                ) : null}

                {item.verdict === 'safe' ? (
                  <Text
                    style={[
                      styles.safeReasonText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t('profileReasonSafe')}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* Avviso obbligatorio di sicurezza */}
      <View
        style={[
          styles.safetyBox,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons
          name="information-circle"
          size={18}
          color={colors.textSecondary}
          style={styles.reasonIcon}
        />
        <Text style={[styles.safetyText, { color: colors.textSecondary }]}>
          {t('safetyNotice')}
        </Text>
      </View>
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  addBtn: {
    minHeight: 46,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  addBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  countersRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  counterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  counterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  profilesList: {
    gap: spacing.sm,
  },
  profileCard: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    gap: spacing.sm,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  profileName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reasonsWrap: {
    gap: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  reasonIcon: {
    marginTop: 1,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  safeReasonText: {
    fontSize: 13,
    lineHeight: 19,
  },
  safetyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  safetyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
