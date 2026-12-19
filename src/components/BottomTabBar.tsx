import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { usePathname, useRouter, type Href } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLanguage } from '@/i18n/LanguageContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius } from '@/theme/tokens';

type TabRoute = '/' | '/catalog' | '/recipes' | '/shopping-list' | '/settings';

interface TabItem {
  route: TabRoute;
  labelIt: string;
  labelEn: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  activeIcon: React.ComponentProps<typeof Ionicons>['name'];
}

const TABS: TabItem[] = [
  {
    route: '/',
    labelIt: 'Home',
    labelEn: 'Home',
    icon: 'home-outline',
    activeIcon: 'home',
  },
  {
    route: '/catalog',
    labelIt: 'Dispensa',
    labelEn: 'Pantry',
    icon: 'archive-outline',
    activeIcon: 'archive',
  },
  {
    route: '/recipes',
    labelIt: 'Ricette',
    labelEn: 'Recipes',
    icon: 'restaurant-outline',
    activeIcon: 'restaurant',
  },
  {
    route: '/shopping-list',
    labelIt: 'Spesa',
    labelEn: 'Groceries',
    icon: 'basket-outline',
    activeIcon: 'basket',
  },
  {
    route: '/settings',
    labelIt: 'Impostazioni',
    labelEn: 'Settings',
    icon: 'settings-outline',
    activeIcon: 'settings',
  },
];

const TAB_ROUTE_SET = new Set<string>(TABS.map((tab) => tab.route));

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
}

export function isMainTabRoute(pathname: string): boolean {
  return TAB_ROUTE_SET.has(normalizePathname(pathname));
}

export function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useTheme();
  const { language } = useLanguage();

  const currentPath = normalizePathname(pathname);

  if (!isMainTabRoute(currentPath)) {
    return null;
  }

  const bottomPadding = Math.max(
    insets.bottom,
    Platform.OS === 'web' ? 10 : 8
  );

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = currentPath === tab.route;
        const label = language === 'it' ? tab.labelIt : tab.labelEn;

        return (
          <Pressable
            key={tab.route}
            onPress={() => {
              if (isActive) return;
              Haptics.selectionAsync().catch(() => {});
              router.replace(tab.route as Href);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={label}
            style={styles.tabButton}
          >
            <View
              style={[
                styles.iconPill,
                isActive && { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={21}
                color={isActive ? colors.primary : colors.textSecondary}
              />
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              style={[
                styles.label,
                {
                  color: isActive ? colors.primary : colors.textSecondary,
                  fontFamily: isActive ? fonts.bold : fonts.medium,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  iconPill: {
    width: 54,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
});
