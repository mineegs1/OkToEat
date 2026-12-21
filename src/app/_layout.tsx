import 'react-native-url-polyfill/auto';

import {
  Fredoka_600SemiBold,
  Fredoka_700Bold,
} from '@expo-google-fonts/fredoka';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomTabBar } from '@/components/BottomTabBar';
import { OkiSplashOverlay } from '@/components/OkiSplashOverlay';
import { useAutoUpdate } from '@/hooks/useAutoUpdate';
import { LanguageProvider, useLanguage } from '@/i18n/LanguageContext';
import { FamilyProvider, useFamily } from '@/store/FamilyContext';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

function AppNavigator() {
  const { colors, fonts, isDark } = useTheme();
  const { language } = useLanguage();
  const { isLoading, gdprConsent } = useFamily();
  const segments = useSegments();
  const router = useRouter();

  useAutoUpdate(language);

  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const inOnboarding = segments[0] === 'onboarding';
  const needsOnboardingRedirect =
    !isLoading && !gdprConsent.accepted && !inOnboarding;

  useEffect(() => {
    if (needsOnboardingRedirect) {
      router.replace('/onboarding');
    }
  }, [needsOnboardingRedirect, router]);

  const fontsReady = fontsLoaded || Boolean(fontError);
  const isAppReady = !isLoading && fontsReady && !needsOnboardingRedirect;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {!isLoading ? (
        <View style={styles.appShell}>
          <View style={styles.stackContainer}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              <Stack.Screen name="catalog" options={{ animation: 'none' }} />
              <Stack.Screen name="recipes" options={{ animation: 'none' }} />
              <Stack.Screen
                name="shopping-list"
                options={{ animation: 'none' }}
              />
              <Stack.Screen name="settings" options={{ animation: 'none' }} />
            </Stack>
          </View>
          <BottomTabBar />
        </View>
      ) : null}
      <OkiSplashOverlay
        isAppReady={isAppReady}
        titleFontFamily={fontsLoaded ? fonts.displayBold : undefined}
        bodyFontFamily={fontsLoaded ? fonts.semiBold : undefined}
      />
    </View>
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
  root: {
    flex: 1,
  },
  appShell: {
    flex: 1,
  },
  stackContainer: {
    flex: 1,
  },
});
