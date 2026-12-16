import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { FamilyProvider, useFamily } from '@/store/FamilyContext';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

function RootNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, isDark } = useTheme();
  const { isLoading, gdprConsent } = useFamily();

  useEffect(() => {
    if (isLoading) return;
    if (!gdprConsent.accepted && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [isLoading, gdprConsent.accepted, pathname, router]);

  if (isLoading) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: colors.background },
        ]}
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
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <FamilyProvider>
            <RootNavigator />
          </FamilyProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
