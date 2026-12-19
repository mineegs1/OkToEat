import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAnimatedValue } from '@/hooks/useAnimatedValue';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';


interface BentoCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function BentoCard({
  children,
  onPress,
  style,
  accessibilityLabel,
}: BentoCardProps) {
  const { colors } = useTheme();
  const scale = useAnimatedValue(1);
  const translateY = useAnimatedValue(0);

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
      <View style={cardStyle} accessibilityLabel={accessibilityLabel}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 0.98,
            speed: 32,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(translateY, {
            toValue: 1.5,
            speed: 32,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
      }}
      onPressOut={() => {
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 1,
            speed: 32,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(translateY, {
            toValue: 0,
            speed: 32,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.pressableWrapper, wrapperFlexStyle]}
    >
      <Animated.View
        style={[
          cardStyle,
          { transform: [{ translateY }, { scale }] },
        ]}
      >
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
