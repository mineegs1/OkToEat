import 'react-native-url-polyfill/auto';

import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { FamilyProvider, useFamily } from '@/store/FamilyContext';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

function AppNavigator() {
  const { colors, isDark } = useTheme();
  const { isLoading, gdprConsent } = useFamily();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const inOnboarding = segments[0] === 'onboarding';

    if (!gdprConsent.accepted && !inOnboarding) {
      router.replace('/onboarding');
    } else if (gdprConsent.accepted && inOnboarding) {
      router.replace('/');
    }
  }, [isLoading, gdprConsent.accepted, segments, router]);

  if (isLoading) {
    return (
      <View
        style={[styles.loadingWrap, { backgroundColor: colors.background }]}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <FamilyProvider>
          <AppNavigator />
        </FamilyProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
