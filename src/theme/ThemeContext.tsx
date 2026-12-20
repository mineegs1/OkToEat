import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import { setWebStatusBarColor } from '@/utils/webStatusBar';

import {
  darkColors,
  fonts,
  lightColors,
  type ResolvedTheme,
  type ThemeColors,
  type ThemeFonts,
  type ThemePreference,
} from './tokens';

const THEME_STORAGE_KEY = '@oktoeat/theme_preference';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  colors: ThemeColors;
  fonts: ThemeFonts;
  isDark: boolean;
  setPreference: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('light');

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (!isMounted) return;
        if (saved === 'system' || saved === 'light' || saved === 'dark') {
          setPreferenceState(saved);
        }
      })
      .catch(() => {
        // Fallback silenzioso al tema chiaro se lo storage non è disponibile
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  };

  const resolvedTheme: ResolvedTheme =
    preference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : preference;

  useEffect(() => {
    const isDarkTheme = resolvedTheme === 'dark';
    const nextColors = isDarkTheme ? darkColors : lightColors;
    setWebStatusBarColor(nextColors.background, isDarkTheme);
  }, [resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      colors: resolvedTheme === 'dark' ? darkColors : lightColors,
      fonts,
      isDark: resolvedTheme === 'dark',
      setPreference,
    }),
    [preference, resolvedTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve essere usato dentro ThemeProvider');
  }
  return ctx;
}
