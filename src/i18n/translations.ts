export type Language = 'it' | 'en';

const it = {
  appName: 'OkToEat',
  tagline: 'Controllo allergeni chiaro e veloce per tutta la famiglia.',
  homeGreeting: 'Pronto per la spesa',
  scanButton: 'Scansiona prodotto',
  scanSubtitle: 'Inquadra il codice a barre o inseriscilo a mano',
  bentoProfilesTitle: 'Profili famiglia',
  bentoOfflineTitle: 'Modalità offline',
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

  // Fase 4 — Scanner & Open Food Facts
  homeOfflineCountEmpty: 'Nessun prodotto ancora in cache',
  homeOfflineCountSingle: '1 prodotto pronto offline',
  homeOfflineCountPlural: 'prodotti pronti offline',
  scannerTitle: 'Scanner codice a barre',
  scannerHint: 'Inquadra il codice a barre dentro il riquadro',
  scannerTorchOn: 'Torcia accesa',
  scannerTorchOff: 'Torcia',
  scannerManualButton: 'Inserisci a mano',
  scannerPermissionTitle: 'Serve l’accesso alla fotocamera',
  scannerPermissionBody:
    'OkToEat usa la fotocamera solo per scansionare i codici a barre e, nella Fase 6, fotografare le etichette degli ingredienti.',
  scannerPermissionButton: 'Consenti fotocamera',
  scannerManualTitle: 'Inserisci codice a barre',
  scannerManualSubtitle:
    'Digita le 8–14 cifre stampate sotto il codice a barre.',
  scannerManualPlaceholder: 'Es. 8000500310427',
  scannerManualSearch: 'Cerca prodotto',
  scannerInvalidBarcode:
    'Inserisci un codice a barre valido (da 8 a 14 cifre).',
  productLoading: 'Ricerca prodotto su Open Food Facts...',
  productSourceOnline: 'Open Food Facts · Online',
  productSourceCache: 'Cache locale · Offline',
  productOfflineFallback:
    'Connessione assente: mostrati gli ultimi dati salvati sul telefono.',
  productRefreshButton: 'Aggiorna',
  productBarcodeLabel: 'Codice a barre',
  productIngredientsTitle: 'Ingredienti rilevati',
  productIngredientsMissingTitle: 'Ingredienti mancanti o incompleti',
  productIngredientsMissingBody:
    'Nei dati disponibili manca l’elenco completo degli ingredienti. Per sicurezza questo prodotto non potrà mai ricevere un semaforo verde. Nella Fase 6 potrai fotografare l’etichetta (OCR).',
  productAllergensTagsTitle: 'Allergeni dichiarati (Open Food Facts)',
  productTracesTagsTitle: 'Possibili tracce dichiarate',
  productNoneDeclared: 'Nessuno segnalato nei tag',
  productNotFoundTitle: 'Prodotto non trovato',
  productNotFoundBody:
    'Questo codice a barre non è presente su Open Food Facts. Nella Fase 6 potrai fotografare l’etichetta con OCR per analizzare gli ingredienti.',
  productNetworkErrorTitle: 'Connessione non disponibile',
  productNetworkErrorBody:
    'Impossibile contattare Open Food Facts e questo prodotto non è ancora salvato nella cache offline.',
  productRetryButton: 'Riprova',
  productScanAnother: 'Scansiona un altro prodotto',
  productOffAttribution:
    'Dati prodotto da Open Food Facts (licenza ODbL). Controlla sempre l’etichetta fisica.',

  // Fase 5 — Motore Allergeni & Verdetto Famiglia
  familyVerdictTitle: 'Chi può mangiarlo in famiglia',
  familyVerdictNoProfilesTitle: 'Nessun profilo configurato',
  familyVerdictNoProfilesBody:
    'Aggiungi almeno un profilo familiare per vedere subito il semaforo personalizzato.',
  familyVerdictAddProfile: 'Crea profilo',
  overallDangerTitle: 'Attenzione: non adatto ad alcuni familiari',
  overallWarningTitle: 'Verifica richiesta: tracce o dati incompleti',
  overallSafeTitle: 'Nessun allergene rilevato per la famiglia',
  profileVerdictDanger: 'Non adatto',
  profileVerdictWarning: 'Attenzione',
  profileVerdictSafe: 'Nessun allergene rilevato',
  matchReasonIngredient: 'Trovato negli ingredienti:',
  matchReasonTag: 'Dichiarato nei tag allergeni:',
  matchReasonTraceText: 'Possibili tracce nell’etichetta:',
  matchReasonTraceTag: 'Possibili tracce dichiarate:',
  profileReasonIncomplete:
    'Ingredienti mancanti o incompleti: impossibile confermare l’assenza di allergeni.',
  profileReasonSafe:
    'Nessun allergene del profilo rilevato nei dati disponibili.',
  verdictCountDanger: 'No',
  verdictCountWarning: 'Dubbio',
  verdictCountSafe: 'OK*',

  // Fase 5.1 — Rifiniture sicurezza & UX
  matchReasonLactoseResidual:
    'Prodotto delattosato (possibili residui di lattosio):',
  ingredientsOriginalLabelIt: 'Etichetta originale (IT)',
  ingredientsOriginalLabelEn: 'Etichetta originale (EN)',
  ingredientsOriginalLabelOther: 'Etichetta originale',
  unsavedChangesTitle: 'Uscire senza salvare?',
  unsavedChangesBody:
    'Hai modificato questo profilo senza salvare. Se esci ora le modifiche andranno perse.',
  unsavedChangesStay: 'Resta',
  unsavedChangesDiscard: 'Esci senza salvare',
} as const;

export type TranslationKey = keyof typeof it;

const en: Record<TranslationKey, string> = {
  appName: 'OkToEat',
  tagline: 'Fast, clear allergen checks for the whole family.',
  homeGreeting: 'Ready to shop',
  scanButton: 'Scan product',
  scanSubtitle: 'Point at a barcode or enter it manually',
  bentoProfilesTitle: 'Family profiles',
  bentoOfflineTitle: 'Offline mode',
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

  // Phase 4 — Scanner & Open Food Facts
  homeOfflineCountEmpty: 'No products cached yet',
  homeOfflineCountSingle: '1 product ready offline',
  homeOfflineCountPlural: 'products ready offline',
  scannerTitle: 'Barcode scanner',
  scannerHint: 'Align the barcode inside the frame',
  scannerTorchOn: 'Torch on',
  scannerTorchOff: 'Torch',
  scannerManualButton: 'Enter manually',
  scannerPermissionTitle: 'Camera access needed',
  scannerPermissionBody:
    'OkToEat uses the camera only to scan barcodes and, in Phase 6, photograph ingredient labels.',
  scannerPermissionButton: 'Allow camera',
  scannerManualTitle: 'Enter barcode',
  scannerManualSubtitle: 'Type the 8–14 digits printed below the barcode.',
  scannerManualPlaceholder: 'E.g. 8000500310427',
  scannerManualSearch: 'Look up product',
  scannerInvalidBarcode: 'Enter a valid barcode (8 to 14 digits).',
  productLoading: 'Looking up product on Open Food Facts...',
  productSourceOnline: 'Open Food Facts · Online',
  productSourceCache: 'Local cache · Offline',
  productOfflineFallback:
    'No internet connection: showing the latest data saved on this phone.',
  productRefreshButton: 'Refresh',
  productBarcodeLabel: 'Barcode',
  productIngredientsTitle: 'Detected ingredients',
  productIngredientsMissingTitle: 'Missing or incomplete ingredients',
  productIngredientsMissingBody:
    'Available data does not include the full ingredient list. For safety, this product can never get a green light. In Phase 6 you will be able to scan the label (OCR).',
  productAllergensTagsTitle: 'Declared allergens (Open Food Facts)',
  productTracesTagsTitle: 'Declared possible traces',
  productNoneDeclared: 'None listed in tags',
  productNotFoundTitle: 'Product not found',
  productNotFoundBody:
    'This barcode is not in Open Food Facts yet. In Phase 6 you will be able to photograph the label with OCR to analyze ingredients.',
  productNetworkErrorTitle: 'Connection unavailable',
  productNetworkErrorBody:
    'Could not reach Open Food Facts and this product is not saved in your offline cache yet.',
  productRetryButton: 'Try again',
  productScanAnother: 'Scan another product',
  productOffAttribution:
    'Product data from Open Food Facts (ODbL license). Always double-check the physical label.',

  // Phase 5 — Allergen Engine & Family Verdicts
  familyVerdictTitle: 'Who can eat this in your family',
  familyVerdictNoProfilesTitle: 'No family profiles yet',
  familyVerdictNoProfilesBody:
    'Add at least one family profile to see personalized traffic-light verdicts.',
  familyVerdictAddProfile: 'Create profile',
  overallDangerTitle: 'Warning: unsuitable for some family members',
  overallWarningTitle: 'Check required: traces or incomplete data',
  overallSafeTitle: 'No allergens detected for your family',
  profileVerdictDanger: 'Avoid',
  profileVerdictWarning: 'Caution',
  profileVerdictSafe: 'No allergen detected',
  matchReasonIngredient: 'Found in ingredients:',
  matchReasonTag: 'Declared in allergen tags:',
  matchReasonTraceText: 'Possible traces on label:',
  matchReasonTraceTag: 'Declared possible traces:',
  profileReasonIncomplete:
    'Missing or incomplete ingredients: cannot confirm allergen absence.',
  profileReasonSafe: 'No profile allergens detected in available data.',
  verdictCountDanger: 'Avoid',
  verdictCountWarning: 'Caution',
  verdictCountSafe: 'OK*',

  // Phase 5.1 — Safety & UX polish
  matchReasonLactoseResidual:
    'Lactose-free dairy (possible residual lactose):',
  ingredientsOriginalLabelIt: 'Original label (IT)',
  ingredientsOriginalLabelEn: 'Original label (EN)',
  ingredientsOriginalLabelOther: 'Original label',
  unsavedChangesTitle: 'Leave without saving?',
  unsavedChangesBody:
    'You have unsaved changes to this profile. If you leave now, they will be lost.',
  unsavedChangesStay: 'Stay',
  unsavedChangesDiscard: 'Discard changes',
};

export const translations: Record<Language, Record<TranslationKey, string>> = {
  it,
  en,
};
