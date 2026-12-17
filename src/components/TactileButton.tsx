import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface TactileButtonProps {
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}

export function TactileButton({
  title,
  subtitle,
  icon,
  onPress,
}: TactileButtonProps) {
  const { colors, fonts, isDark } = useTheme();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const iconBadgeBg = isDark
    ? 'rgba(11, 17, 32, 0.14)'
    : 'rgba(255, 255, 255, 0.22)';

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        scale.value = withSpring(0.98, { damping: 16, stiffness: 340 });
        translateY.value = withSpring(2, { damping: 16, stiffness: 340 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 340 });
        translateY.value = withSpring(0, { damping: 16, stiffness: 340 });
      }}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
    >
      <Animated.View
        style={[
          styles.button,
          {
            backgroundColor: colors.primary,
            borderColor: colors.primaryPressed,
          },
          animatedStyle,
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: iconBadgeBg }]}>
          <Ionicons name={icon} size={26} color={colors.onPrimary} />
        </View>
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.title,
              { color: colors.onPrimary, fontFamily: fonts.displayBold },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: colors.onPrimary, fontFamily: fonts.semiBold },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Ionicons
          name="chevron-forward"
          size={22}
          color={colors.onPrimary}
          style={styles.chevron}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 68,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: 0.1,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.9,
  },
  chevron: {
    opacity: 0.9,
  },
});
