import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAnimatedValue } from '@/hooks/useAnimatedValue';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';


interface TactileButtonProps {
  title: string;
  subtitle?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function TactileButton({
  title,
  subtitle,
  icon,
  onPress,
}: TactileButtonProps) {
  const { colors, fonts, isDark } = useTheme();
  const scale = useAnimatedValue(1);
  const translateY = useAnimatedValue(0);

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
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 0.98,
            speed: 34,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(translateY, {
            toValue: 2,
            speed: 34,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
      }}
      onPressOut={() => {
        Animated.parallel([
          Animated.spring(scale, {
            toValue: 1,
            speed: 34,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(translateY, {
            toValue: 0,
            speed: 34,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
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
            transform: [{ translateY }, { scale }],
          },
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
