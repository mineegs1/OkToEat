export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  dangerText: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  warningText: string;
  safe: string;
  safeSoft: string;
  safeBorder: string;
  safeText: string;
}

export const lightColors: ThemeColors = {
  background: '#F6F8FB',
  surface: '#FFFFFF',
  surfaceElevated: '#F0F4FA',
  border: '#DCE3F0',
  borderStrong: '#C5D1E6',
  text: '#111827',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primary: '#3B5BDB',
  primaryPressed: '#2F4AC2',
  primarySoft: '#EDF2FF',
  onPrimary: '#FFFFFF',
  accent: '#0EA5A4',
  accentSoft: '#E6FAF9',
  accentText: '#0F766E',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  dangerText: '#991B1B',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
  warningText: '#92400E',
  safe: '#16A34A',
  safeSoft: '#F0FDF4',
  safeBorder: '#BBF7D0',
  safeText: '#166534',
};

export const darkColors: ThemeColors = {
  background: '#0D111A',
  surface: '#161D2B',
  surfaceElevated: '#1E2738',
  border: '#2B364F',
  borderStrong: '#3B4A6B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#748FFC',
  primaryPressed: '#5C7CFA',
  primarySoft: '#1E294B',
  onPrimary: '#0B1120',
  accent: '#2DD4BF',
  accentSoft: '#133136',
  accentText: '#5EEAD4',
  danger: '#F87171',
  dangerSoft: '#35181C',
  dangerBorder: '#7F1D1D',
  dangerText: '#FCA5A5',
  warning: '#FBBF24',
  warningSoft: '#332512',
  warningBorder: '#78350F',
  warningText: '#FDE68A',
  safe: '#4ADE80',
  safeSoft: '#132D1E',
  safeBorder: '#166534',
  safeText: '#86EFAC',
};

export const fonts = {
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

export type ThemeFonts = typeof fonts;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 999,
} as const;
