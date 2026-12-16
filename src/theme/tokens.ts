export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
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
  background: '#F2F4F7',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primary: '#3B5BDB',
  primarySoft: '#EEF2FF',
  onPrimary: '#FFFFFF',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  dangerText: '#991B1B',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
  warningText: '#92400E',
  safe: '#15803D',
  safeSoft: '#F0FDF4',
  safeBorder: '#BBF7D0',
  safeText: '#166534',
};

export const darkColors: ThemeColors = {
  background: '#0D1117',
  surface: '#161B22',
  surfaceElevated: '#1F2937',
  border: '#30363D',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#6382FF',
  primarySoft: '#1E293B',
  onPrimary: '#FFFFFF',
  danger: '#F87171',
  dangerSoft: '#3B1219',
  dangerBorder: '#7F1D1D',
  dangerText: '#FCA5A5',
  warning: '#FBBF24',
  warningSoft: '#35230A',
  warningBorder: '#78350F',
  warningText: '#FDE68A',
  safe: '#4ADE80',
  safeSoft: '#0D2818',
  safeBorder: '#14532D',
  safeText: '#86EFAC',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  full: 9999,
} as const;
