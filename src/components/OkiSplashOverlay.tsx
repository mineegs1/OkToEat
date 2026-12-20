import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { OkiMascot } from '@/components/OkiMascot';
import { useAnimatedValue } from '@/hooks/useAnimatedValue';
import { useTheme } from '@/theme/ThemeContext';
import { setWebStatusBarOverride } from '@/utils/webStatusBar';

interface OkiSplashOverlayProps {
  isAppReady: boolean;
  titleFontFamily?: string;
  bodyFontFamily?: string;
  onFinished?: () => void;
}

const HOLD_AFTER_READY_MS = 850;
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function OkiSplashOverlay({
  isAppReady,
  titleFontFamily,
  bodyFontFamily,
  onFinished,
}: OkiSplashOverlayProps) {
  const { isDark } = useTheme();
  const [hidden, setHidden] = useState(false);

  const onFinishedRef = useRef(onFinished);
  const sequenceStartedRef = useRef(false);

  const scaleAnim = useAnimatedValue(0.82);
  const textOpacity = useAnimatedValue(0);
  const textTranslateY = useAnimatedValue(12);
  const overlayOpacity = useAnimatedValue(1);
  const overlayScale = useAnimatedValue(1);

  const bgColor = isDark ? '#0D111A' : '#3B5BDB';

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    if (!hidden) {
      setWebStatusBarOverride(bgColor, true);
    }
    return () => {
      setWebStatusBarOverride(null);
    };
  }, [bgColor, hidden]);

  useEffect(() => {
    if (!isAppReady || sequenceStartedRef.current) return;
    sequenceStartedRef.current = true;

    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    const frameId = requestAnimationFrame(() => {
      // 1. Ingresso elastico di Oki e comparsa pulita del titolo
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 360,
          delay: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 360,
          delay: 120,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();

      // 2. Breve pausa leggibile, poi dissolvenza fluida verso l'app
      holdTimer = setTimeout(() => {
        // Riporta subito la barra di stato al colore del tema mentre la splash sfuma
        setWebStatusBarOverride(null);

        Animated.parallel([
          Animated.timing(overlayOpacity, {
            toValue: 0,
            duration: 320,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(overlayScale, {
            toValue: 1.04,
            duration: 320,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start(({ finished }) => {
          if (finished) {
            setHidden(true);
            onFinishedRef.current?.();
          }
        });
      }, HOLD_AFTER_READY_MS);
    });

    return () => {
      cancelAnimationFrame(frameId);
      if (holdTimer) clearTimeout(holdTimer);
    };
  }, [
    isAppReady,
    scaleAnim,
    textOpacity,
    textTranslateY,
    overlayOpacity,
    overlayScale,
  ]);

  if (hidden) return null;

  const badgeColor = isDark ? '#1E294B' : '#FFFFFF';
  const subtitleColor = isDark
    ? 'rgba(248, 250, 252, 0.78)'
    : 'rgba(255, 255, 255, 0.88)';

  return (
    <Animated.View
      collapsable={false}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: bgColor,
          opacity: overlayOpacity,
          transform: [{ scale: overlayScale }],
        },
      ]}
      pointerEvents="auto"
      accessibilityRole="progressbar"
      accessibilityLabel="OkToEat"
    >
      <StatusBar style="light" />
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoBadge,
            {
              backgroundColor: badgeColor,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <OkiMascot size={108} mood="happy" />
        </Animated.View>

        <Animated.View
          style={[
            styles.textBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text
            style={[
              styles.title,
              titleFontFamily ? { fontFamily: titleFontFamily } : undefined,
            ]}
          >
            OkToEat
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: subtitleColor },
              bodyFontFamily ? { fontFamily: bodyFontFamily } : undefined,
            ]}
          >
            Un alleato chiaro per la spesa
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 9999,
    elevation: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 18,
  },
  logoBadge: {
    width: 132,
    height: 132,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B1226',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 8,
  },
  textBlock: {
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '600',
  },
});
