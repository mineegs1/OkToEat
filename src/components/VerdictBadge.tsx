import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

export type VerdictLevel = 'danger' | 'warning' | 'safe';

interface VerdictBadgeProps {
  level: VerdictLevel;
  label: string;
}

const ICONS: Record<VerdictLevel, React.ComponentProps<typeof Ionicons>['name']> = {
  danger: 'close-circle',
  warning: 'warning',
  safe: 'checkmark-circle',
};

export function VerdictBadge({ level, label }: VerdictBadgeProps) {
  const { colors, fonts } = useTheme();

  const palette = {
    danger: {
      bg: colors.dangerSoft,
      border: colors.dangerBorder,
      icon: colors.danger,
      text: colors.dangerText,
    },
    warning: {
      bg: colors.warningSoft,
      border: colors.warningBorder,
      icon: colors.warning,
      text: colors.warningText,
    },
    safe: {
      bg: colors.safeSoft,
      border: colors.safeBorder,
      icon: colors.safe,
      text: colors.safeText,
    },
  }[level];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[
        styles.container,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}
    >
      <Ionicons name={ICONS[level]} size={20} color={palette.icon} />
      <Text
        style={[
          styles.label,
          { color: palette.text, fontFamily: fonts.bold },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    flexShrink: 1,
  },
});
