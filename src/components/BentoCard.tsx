import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface BentoCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function BentoCard({
  children,
  onPress,
  style,
  accessibilityLabel,
}: BentoCardProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const flatStyle = StyleSheet.flatten(style);
  const wrapperFlexStyle =
    flatStyle?.flex !== undefined ? { flex: flatStyle.flex } : undefined;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderBottomColor: colors.borderStrong,
    },
    style,
  ];

  if (!onPress) {
    return (
      <Animated.View style={cardStyle} accessibilityLabel={accessibilityLabel}>
        {children}
      </Animated.View>
    );
  }

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        scale.value = withSpring(0.98, { damping: 18, stiffness: 320 });
        translateY.value = withSpring(1.5, { damping: 18, stiffness: 320 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
        translateY.value = withSpring(0, { damping: 18, stiffness: 320 });
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.pressableWrapper, wrapperFlexStyle]}
    >
      <Animated.View style={[cardStyle, animatedStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressableWrapper: {
    flexShrink: 1,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    padding: spacing.lg,
  },
});
