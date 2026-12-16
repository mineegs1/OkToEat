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

  // Fase 3 — Onboarding & GDPR
  onboardingStepBadge1: 'Passo 1 di 2 · Privacy GDPR',
  onboardingStepBadge2: 'Passo 2 di 2 · Primo profilo',
  gdprTitle: 'I tuoi dati sanitari sono al sicuro',
  gdprSubtitle:
    'Prima di iniziare, ecco come OkToEat tratta le informazioni su allergie e intolleranze secondo il GDPR.',
  gdprPointLocalTitle: 'Salvati solo sul tuo telefono',
  gdprPointLocalDesc:
    'Profili e allergeni vengono salvati nel database locale SQLite. Nessun dato sanitario viene condiviso o venduto a terzi.',
  gdprPointControlTitle: 'Controllo totale e cancellazione',
  gdprPointControlDesc:
    'Puoi modificare i profili o eliminare definitivamente tutti i tuoi dati in qualsiasi momento con un solo tocco.',
  gdprPointSafetyTitle: 'Supporto alla spesa, non consiglio medico',
  gdprPointSafetyDesc:
    'Il verde non garantisce mai la sicurezza al 100%. Verifica sempre gli ingredienti sull’etichetta fisica.',
  gdprCheckboxHealth:
    'Acconsento al salvataggio locale dei dati su allergie e intolleranze (Art. 9 GDPR).',
  gdprCheckboxSafety:
    'Ho capito che devo sempre controllare l’etichetta fisica del prodotto.',
  gdprAcceptButton: 'Accetta e crea il primo profilo',
  gdprRequiredError: 'Spunta entrambe le conferme per continuare.',
  onboardingProfileTitle: 'Crea il primo profilo',
  onboardingProfileSubtitle:
    'Inizia da te o da un familiare. Potrai aggiungere altre persone subito dopo.',
  onboardingFinishButton: 'Salva profilo e inizia',

  // Fase 3 — Modulo profilo & allergeni
  profileNameLabel: 'Nome del profilo',
  profileNamePlaceholder: 'Es. Marco, Mamma, Sofia...',
  profileNameError: 'Inserisci un nome per il profilo.',
  profileAvatarLabel: 'Colore avatar',
  euAllergensTitle: 'I 14 allergeni UE e lattosio',
  euAllergensSubtitle: 'Tocca gli elementi da evitare per questo profilo.',
  customAllergensTitle: 'Aggiungi voce personalizzata',
  customAllergensPlaceholder: 'Es. nichel, fragole, lievito...',
  addButton: 'Aggiungi',
  customDuplicateError: 'Questa voce è già presente nel profilo.',
  selectedAllergensTitle: 'Livello di gravità e tracce',
  selectedAllergensEmpty:
    'Nessun allergene selezionato. Puoi salvare anche un profilo senza restrizioni (utile per il confronto in famiglia).',
  severityIntolerance: 'Intolleranza',
  severityAllergy: 'Allergia',
  severitySevere: 'Grave',
  avoidTracesLabel: 'Evita "possibili tracce"',
  avoidTracesHint:
    'Segnala in giallo i prodotti con avvisi di contaminazione crociata.',
  saveProfileButton: 'Salva profilo',
  deleteProfileButton: 'Elimina profilo',
  deleteProfileConfirmTitle: 'Eliminare questo profilo?',
  deleteProfileConfirmBody:
    'Il profilo e le sue allergie saranno rimossi definitivamente da questo telefono.',
  cancelButton: 'Annulla',
  confirmDeleteButton: 'Elimina',

  // Fase 3 — Schermata Profili & Privacy
  profilesScreenTitle: 'Profili famiglia',
  profilesScreenSubtitle:
    'Dopo ogni scansione vedrai subito chi può mangiare il prodotto e chi no.',
  addProfileButton: 'Aggiungi familiare',
  noAllergensBadge: 'Nessuna restrizione',
  allergenCountSingle: '1 allergene',
  allergenCountPlural: 'allergeni',
  tracesTag: 'No tracce',
  editProfileTitle: 'Modifica profilo',
  newProfileTitle: 'Nuovo profilo',
  backButton: 'Indietro',
  homeProfilesCountEmpty: 'Tocca per aggiungere',
  homeProfilesSingle: '1 profilo attivo',
  homeProfilesPlural: 'profili attivi',
  homeProfilesManage: 'Gestisci',
  privacySectionTitle: 'Privacy e dati (GDPR)',
  privacyConsentActive:
    'Consenso locale attivo · Dati salvati solo su questo telefono.',
  wipeDataButton: 'Elimina tutti i miei dati',
  wipeDataConfirmTitle: 'Cancellare tutti i dati?',
  wipeDataConfirmBody:
    'Tutti i profili familiari, gli allergeni e il consenso GDPR verranno eliminati definitivamente da questo telefono.',
  wipeDataConfirmAction: 'Elimina tutto',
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

  // Phase 3 — Onboarding & GDPR
  onboardingStepBadge1: 'Step 1 of 2 · GDPR Privacy',
  onboardingStepBadge2: 'Step 2 of 2 · First profile',
  gdprTitle: 'Your health data stays private',
  gdprSubtitle:
    'Before we start, here is how OkToEat handles allergy and intolerance information under GDPR.',
  gdprPointLocalTitle: 'Stored only on your phone',
  gdprPointLocalDesc:
    'Profiles and allergens are saved in the local SQLite database. No health data is shared or sold to third parties.',
  gdprPointControlTitle: 'Full control and deletion',
  gdprPointControlDesc:
    'You can edit profiles or permanently delete all your data at any time with a single tap.',
  gdprPointSafetyTitle: 'Shopping aid, not medical advice',
  gdprPointSafetyDesc:
    'Green never guarantees 100% safety. Always verify ingredients on the physical label.',
  gdprCheckboxHealth:
    'I consent to local storage of allergy and intolerance data (GDPR Art. 9).',
  gdprCheckboxSafety:
    'I understand I must always check the physical product label.',
  gdprAcceptButton: 'Accept & create first profile',
  gdprRequiredError: 'Please check both boxes to continue.',
  onboardingProfileTitle: 'Create your first profile',
  onboardingProfileSubtitle:
    'Start with yourself or a family member. You can add more people right after.',
  onboardingFinishButton: 'Save profile & start',

  // Phase 3 — Profile & allergen form
  profileNameLabel: 'Profile name',
  profileNamePlaceholder: 'E.g. Alex, Mom, Sofia...',
  profileNameError: 'Please enter a profile name.',
  profileAvatarLabel: 'Avatar color',
  euAllergensTitle: '14 EU allergens & lactose',
  euAllergensSubtitle: 'Tap the items to avoid for this profile.',
  customAllergensTitle: 'Add custom item',
  customAllergensPlaceholder: 'E.g. nickel, strawberries, yeast...',
  addButton: 'Add',
  customDuplicateError: 'This item is already in the profile.',
  selectedAllergensTitle: 'Severity level & traces',
  selectedAllergensEmpty:
    'No allergens selected. You can still save a profile with no restrictions (useful for family comparison).',
  severityIntolerance: 'Intolerance',
  severityAllergy: 'Allergy',
  severitySevere: 'Severe',
  avoidTracesLabel: 'Avoid "may contain traces"',
  avoidTracesHint:
    'Flags products with cross-contamination warnings in yellow.',
  saveProfileButton: 'Save profile',
  deleteProfileButton: 'Delete profile',
  deleteProfileConfirmTitle: 'Delete this profile?',
  deleteProfileConfirmBody:
    'This profile and its allergens will be permanently removed from this device.',
  cancelButton: 'Cancel',
  confirmDeleteButton: 'Delete',

  // Phase 3 — Profiles screen & Privacy
  profilesScreenTitle: 'Family profiles',
  profilesScreenSubtitle:
    'After every scan you will instantly see who can eat the product and who cannot.',
  addProfileButton: 'Add family member',
  noAllergensBadge: 'No restrictions',
  allergenCountSingle: '1 allergen',
  allergenCountPlural: 'allergens',
  tracesTag: 'No traces',
  editProfileTitle: 'Edit profile',
  newProfileTitle: 'New profile',
  backButton: 'Back',
  homeProfilesCountEmpty: 'Tap to add',
  homeProfilesSingle: '1 active profile',
  homeProfilesPlural: 'active profiles',
  homeProfilesManage: 'Manage',
  privacySectionTitle: 'Privacy & data (GDPR)',
  privacyConsentActive:
    'Local consent active · Data stored only on this device.',
  wipeDataButton: 'Delete all my data',
  wipeDataConfirmTitle: 'Delete all data?',
  wipeDataConfirmBody:
    'All family profiles, allergens, and GDPR consent will be permanently deleted from this device.',
  wipeDataConfirmAction: 'Delete everything',
};

export const translations: Record<Language, Record<TranslationKey, string>> = {
  it,
  en,
};
