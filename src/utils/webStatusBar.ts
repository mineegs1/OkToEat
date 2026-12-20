import { Platform } from 'react-native';

let baseColor = '#F6F8FC';
let baseIsDark = false;
let overrideColor: string | null = null;
let overrideIsDark = true;

function applyStatusBarColor(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return;
  }

  const activeColor = overrideColor ?? baseColor;
  const activeIsDark = overrideColor !== null ? overrideIsDark : baseIsDark;

  try {
    document.documentElement.style.backgroundColor = activeColor;
    document.documentElement.style.colorScheme = activeIsDark
      ? 'dark'
      : 'light';
    if (document.body) {
      document.body.style.backgroundColor = activeColor;
    }

    const existing = document.querySelectorAll('meta[name="theme-color"]');
    existing.forEach((node) => node.remove());

    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', activeColor);
    document.head.appendChild(meta);
  } catch {
    // Ignora in ambienti senza DOM completo
  }
}

export function setWebStatusBarColor(color: string, isDark: boolean): void {
  baseColor = color;
  baseIsDark = isDark;
  applyStatusBarColor();
}

export function setWebStatusBarOverride(
  color: string | null,
  isDark: boolean = true
): void {
  overrideColor = color;
  overrideIsDark = isDark;
  applyStatusBarColor();
}
