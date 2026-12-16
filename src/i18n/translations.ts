export type Language = 'it' | 'en';

const it = {
  appName: 'OkToEat',
  tagline: 'Controllo allergeni chiaro e veloce per tutta la famiglia.',
  homeGreeting: 'Pronto per la spesa',
  scanButton: 'Scansiona prodotto',
  scanSubtitle: 'Inquadra il codice a barre o inseriscilo a mano',
  scanComingSoonTitle: 'Scanner in arrivo nella Fase 4',
  scanComingSoonBody:
    'Qui si aprirà la fotocamera con torcia, lettura codici a barre e analisi allergeni.',
  bentoProfilesTitle: 'Profili famiglia',
  bentoProfilesValue: 'In arrivo · Fase 3',
  bentoOfflineTitle: 'Modalità offline',
  bentoOfflineValue: 'Pronta · SQLite',
  bentoVerdictTitle: 'Anteprima semaforo sicurezza',
  verdictDanger: 'Contiene allergene',
  verdictWarning: 'Possibili tracce o dubbi',
  verdictSafe: 'Nessun allergene rilevato',
  safetyNotice:
    'Il verde non garantisce mai la sicurezza al 100%: controlla sempre l’etichetta fisica, soprattutto in caso di allergie gravi.',
  preferencesTitle: 'Aspetto e lingua',
  themeLabel: 'Tema',
  themeSystem: 'Sistema',
  themeLight: 'Chiaro',
  themeDark: 'Scuro',
  languageLabel: 'Lingua',
  tabHome: 'Home',
  tabProfiles: 'Famiglia',
  tabList: 'Spesa',
} as const;

export type TranslationKey = keyof typeof it;

const en: Record<TranslationKey, string> = {
  appName: 'OkToEat',
  tagline: 'Fast, clear allergen checks for the whole family.',
  homeGreeting: 'Ready to shop',
  scanButton: 'Scan product',
  scanSubtitle: 'Point at a barcode or enter it manually',
  scanComingSoonTitle: 'Scanner coming in Phase 4',
  scanComingSoonBody:
    'This will open the camera with flashlight, barcode scanning, and allergen analysis.',
  bentoProfilesTitle: 'Family profiles',
  bentoProfilesValue: 'Coming · Phase 3',
  bentoOfflineTitle: 'Offline mode',
  bentoOfflineValue: 'Ready · SQLite',
  bentoVerdictTitle: 'Safety traffic-light preview',
  verdictDanger: 'Contains allergen',
  verdictWarning: 'Possible traces or unclear',
  verdictSafe: 'No allergen detected',
  safetyNotice:
    'Green never means 100% safe: always double-check the physical label, especially for severe allergies.',
  preferencesTitle: 'Appearance & language',
  themeLabel: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  languageLabel: 'Language',
  tabHome: 'Home',
  tabProfiles: 'Family',
  tabList: 'List',
};

export const translations: Record<Language, Record<TranslationKey, string>> = {
  it,
  en,
};
