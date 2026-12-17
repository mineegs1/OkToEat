export type Language = 'it' | 'en';

const it = {
  appName: 'OkToEat',
  tagline: 'Il tuo alleato chiaro e veloce per la spesa di tutta la famiglia.',
  homeGreeting: 'Pronto per la spesa?',
  scanButton: 'Scansiona prodotto',
  scanSubtitle: 'Inquadra il codice a barre o inseriscilo a mano',
  bentoProfilesTitle: 'Profili famiglia',
  bentoOfflineTitle: 'Modalità offline',
  bentoVerdictTitle: 'Semaforo sicurezza',
  verdictDanger: 'Contiene allergene',
  verdictWarning: 'Possibili tracce o dubbi',
  verdictSafe: 'Nessun allergene rilevato',
  safetyNotice:
    'Il verde non garantisce mai la sicurezza al 100%: controlla sempre l’etichetta fisica, soprattutto in caso di allergie gravi.',
  preferencesTitle: 'Aspetto, lingua e guida',
  themeLabel: 'Tema',
  themeSystem: 'Sistema',
  themeLight: 'Chiaro',
  themeDark: 'Scuro',
  languageLabel: 'Lingua',

  // Ingresso — 4 slide scorrevoli + Rivedi presentazione
  introSkipButton: 'Salta',
  introNextButton: 'Avanti',
  introStartPrivacyButton: 'Continua alla privacy',
  introFinishReplayButton: 'Torna all’app',
  introSlide1Title: 'Scansiona il codice a barre',
  introSlide1Body:
    'Inquadra la confezione in corsia: Oki controlla gli ingredienti in un attimo, anche quando in negozio non c’è campo.',
  introSlide2Title: 'Un profilo per ogni familiare',
  introSlide2Body:
    'Aggiungi tutte le persone di casa con le loro allergie, intolleranze e l’attenzione alle possibili tracce.',
  introSlide3Title: 'Risultato chiaro a colpo d’occhio',
  introSlide3Body:
    'Rosso, giallo o verde sempre con icona e motivazione: vedi subito chi può mangiare il prodotto e perché.',
  introSlide4Title: 'Controlla sempre l’etichetta',
  introSlide4Body:
    'OkToEat è un aiuto per la spesa, non una garanzia al 100%. Verifica sempre l’etichetta fisica del prodotto, soprattutto in caso di allergie gravi.',
  homeReplayIntroButton: 'Rivedi presentazione',
  homeReplayIntroHint: 'Riguarda la guida introduttiva di OkToEat',

  // Fase 3 — Onboarding & GDPR (testo consenso invariato)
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
  homeProfilesCountEmpty: 'Tocca per aggiungere il primo',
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
  homeOfflineCountEmpty: 'Ancora vuoto · Scansiona per salvare offline',
  homeOfflineCountSingle: '1 prodotto pronto offline',
  homeOfflineCountPlural: 'prodotti pronti offline',
  scannerTitle: 'Scanner codice a barre',
  scannerHint: 'Inquadra il codice a barre dentro il riquadro',
  scannerTorchOn: 'Torcia ON',
  scannerTorchOff: 'Torcia',
  scannerManualButton: 'Codice',
  scannerOcrButton: 'Etichetta',
  scannerPermissionTitle: 'Serve l’accesso alla fotocamera',
  scannerPermissionBody:
    'OkToEat usa la fotocamera per scansionare i codici a barre e fotografare le etichette degli ingredienti.',
  scannerPermissionButton: 'Consenti fotocamera',
  scannerManualTitle: 'Inserisci codice a barre',
  scannerManualSubtitle:
    'Digita le 8–14 cifre stampate sotto il codice a barre.',
  scannerManualPlaceholder: 'Es. 8000500310427',
  scannerManualSearch: 'Cerca prodotto',
  scannerInvalidBarcode:
    'Inserisci un codice a barre valido (da 8 a 14 cifre).',
  productLoading: 'Oki sta cercando gli ingredienti su Open Food Facts...',
  productSourceOnline: 'Open Food Facts · Online',
  productSourceCache: 'Cache locale · Offline',
  productSourceOcr: 'Etichetta OCR · Verificata',
  productOfflineFallback:
    'Connessione assente: mostrati gli ultimi dati salvati sul telefono.',
  productRefreshButton: 'Aggiorna',
  productBarcodeLabel: 'Codice a barre',
  productIngredientsTitle: 'Ingredienti rilevati',
  productIngredientsMissingTitle: 'Ingredienti mancanti o incompleti',
  productIngredientsMissingBody:
    'Nei dati disponibili manca l’elenco completo degli ingredienti. Per sicurezza questo prodotto non potrà mai ricevere un semaforo verde. Fotografa l’etichetta qui sotto per analizzarlo.',
  productAllergensTagsTitle: 'Allergeni dichiarati (Open Food Facts)',
  productTracesTagsTitle: 'Possibili tracce dichiarate',
  productNoneDeclared: 'Nessuno segnalato nei tag',
  productNotFoundTitle: 'Prodotto non ancora in archivio',
  productNotFoundBody:
    'Questo codice a barre non è ancora su Open Food Facts. Fotografa l’etichetta degli ingredienti: Oki ti aiuta a leggerla e salvarla offline.',
  productNetworkErrorTitle: 'Connessione non disponibile',
  productNetworkErrorBody:
    'Non riusciamo a raggiungere Open Food Facts e questo prodotto non è ancora salvato offline. Puoi comunque leggere l’etichetta con la fotocamera o scriverla a mano.',
  productRetryButton: 'Riprova',
  productScanAnother: 'Scansiona un altro prodotto',
  productOffAttribution:
    'Dati prodotto da Open Food Facts (licenza ODbL). Controlla sempre l’etichetta fisica.',

  // Fase 5 — Motore Allergeni & Verdetto Famiglia (tono serio e chiaro)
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

  // Fase 6 — OCR Etichette & Alternative sicure
  productOcrActionButton: 'Fotografa etichetta (OCR)',
  productOcrActionSubtitle:
    'Leggi gli ingredienti dalla confezione e confermali',
  productOcrEditButton: 'Aggiorna da foto etichetta',
  productOcrBannerTitle: 'Etichetta OCR · Verificata',
  productOcrBannerSubtitle: 'Salvata nel tuo catalogo personale offline.',
  ocrScreenTitle: 'Lettura etichetta (OCR)',
  ocrCameraHint: 'Inquadra da vicino e ben a fuoco la lista ingredienti',
  ocrTakePhotoButton: 'Scatta',
  ocrTypeManuallyButton: 'Scrivi a mano',
  ocrManualShortButton: 'A mano',
  ocrProcessingTitle: 'Oki sta leggendo l’etichetta...',
  ocrProcessingSubtitle:
    'Compressione foto ed estrazione della lista ingredienti.',
  ocrReviewTitle: 'Controlla e conferma il testo',
  ocrReviewSafetyBanner:
    'Controlla sempre il testo estratto rispetto all’etichetta fisica prima di analizzarlo: l’OCR può saltare o storpiare alcune parole.',
  ocrAutoTrimmedHint:
    'Abbiamo isolato solo la lista ingredienti dalla foto. Se manca qualcosa, passa al testo completo.',
  ocrModeIngredients: 'Solo ingredienti',
  ocrModeFullText: 'Testo completo OCR',
  ocrProductNameLabel: 'Nome del prodotto (facoltativo)',
  ocrProductNamePlaceholder: 'Es. Biscotti artigianali, Pane di semola...',
  ocrProductDefaultName: 'Prodotto da etichetta',
  ocrIngredientsLabel: 'Ingredienti estratti (modificabili)',
  ocrIngredientsPlaceholder:
    'Scrivi o correggi gli ingredienti esattamente come riportati sulla confezione...',
  ocrIngredientsRequiredError:
    'Inserisci almeno gli ingredienti prima di avviare l’analisi.',
  ocrConfirmAnalyzeButton: 'Conferma e analizza allergeni',
  ocrRetakeButton: 'Scatta un’altra foto',
  ocrErrorNoText:
    'Nessun testo leggibile rilevato. Avvicinati di più con buona luce oppure scrivi gli ingredienti manualmente qui sotto.',
  ocrErrorNetwork:
    'Servizio OCR non raggiungibile (controlla la connessione). Puoi comunque digitare gli ingredienti qui sotto.',
  ocrErrorGeneric:
    'Lettura automatica non riuscita. Puoi riprovare con una foto più nitida o scrivere gli ingredienti qui sotto.',
  alternativesTitle: 'Alternative adatte alla famiglia',
  alternativesSubtitle:
    'Prodotti della stessa categoria che risultano verdi per tutti i profili.',
  alternativesLoading: 'Oki cerca alternative adatte su Open Food Facts...',
  alternativesEmpty:
    'Nessuna alternativa completamente verde trovata in questa categoria al momento.',
  alternativesNetworkError:
    'Impossibile cercare alternative in questo momento. Controlla la connessione e riprova.',
  alternativesRetry: 'Riprova ricerca',
  alternativesGreenTag: 'Verde per tutti*',
  alternativesSafetyNote:
    'Controlla sempre anche l’etichetta fisica dell’eventuale prodotto alternativo.',

  // Fase 6.1 — Catalogo personale
  homeCatalogTitle: 'Catalogo personale e offline',
  homeCatalogOpen: 'Apri',
  homeCatalogOcrSingle: '1 etichetta OCR',
  homeCatalogOcrPlural: 'etichette OCR',
  catalogTitle: 'Catalogo personale',
  catalogSubtitle:
    'Prodotti salvati offline sul telefono, incluse le etichette lette via OCR.',
  catalogSearchPlaceholder: 'Cerca per nome, marca o codice...',
  catalogFilterAll: 'Tutti',
  catalogFilterOcr: 'Etichette OCR',
  catalogFilterOff: 'Open Food Facts',
  catalogEmptyAll:
    'La tua dispensa è ancora vuota. Scansiona il primo prodotto o fotografa un’etichetta per iniziare.',
  catalogEmptyOcr:
    'Nessuna etichetta OCR salvata. Fotografa un prodotto non presente su Open Food Facts per aggiungerlo qui.',
  catalogEmptySearch: 'Nessun prodotto corrisponde alla ricerca.',
  catalogAddOcrButton: 'Aggiungi da etichetta (OCR)',
  catalogDeleteTitle: 'Rimuovere dal catalogo?',
  catalogDeleteBody:
    'Questo prodotto verrà eliminato dalla memoria locale del telefono.',

  // Fase 6.2 — Foto profili & Foto copertina prodotti OCR
  profilePhotoButtonAdd: 'Aggiungi foto',
  profilePhotoButtonChange: 'Cambia foto',
  profilePhotoSheetTitle: 'Foto profilo',
  profilePhotoSheetBody:
    'Scegli come impostare la foto per questo familiare (salvata solo sul telefono).',
  photoTakeCamera: 'Scatta foto',
  photoChooseLibrary: 'Scegli dalla galleria',
  photoRemove: 'Rimuovi foto',
  photoPermissionDeniedTitle: 'Permesso richiesto',
  photoPermissionDeniedBody:
    'Consenti l’accesso a fotocamera o galleria nelle impostazioni del telefono per scegliere una foto.',
  photoPickError: 'Impossibile caricare questa immagine. Riprova.',
  ocrProductPhotoLabel: 'Foto del prodotto (facoltativa)',
  ocrProductPhotoHint:
    'Aggiungi la foto della confezione per riconoscerla subito nel catalogo personale.',
  ocrProductPhotoAdd: 'Aggiungi foto prodotto',
  ocrProductPhotoChange: 'Cambia foto',
  ocrProductPhotoSheetTitle: 'Foto del prodotto',
  ocrProductPhotoSheetBody:
    'Fotografa la confezione o scegli un’immagine dalla galleria.',

  // Fase 7 — Cronologia, Preferiti, Lista Spesa & Supabase
  productFavoriteAdd: 'Salva nei preferiti',
  productFavoriteSaved: 'Nei preferiti',
  productAddToShopping: 'Aggiungi alla spesa',
  productAddedToShopping: 'Nella lista spesa',
  catalogFilterFavorites: 'Preferiti',
  catalogFilterHistory: 'Recenti',
  catalogEmptyFavorites:
    'Nessun preferito ancora. Tocca il cuore nella scheda di un prodotto approvato per ritrovarlo subito qui.',
  catalogEmptyHistory:
    'Nessuna scansione recente ancora. Inquadra il primo codice a barre per iniziare.',
  homeShoppingTitle: 'Lista della spesa',
  homeShoppingEmpty: 'Lista vuota · Cosa mettiamo nel carrello?',
  homeShoppingSingle: '1 articolo da prendere',
  homeShoppingPlural: 'articoli da prendere',
  homeShoppingAllDone: 'Tutto nel carrello!',
  shoppingTitle: 'Lista della spesa',
  shoppingSubtitle:
    'Funziona anche offline. I profili e le allergie restano sempre solo sul tuo telefono.',
  shoppingAddPlaceholder: 'Es. Latte d’avena, mele, pasta di riso...',
  shoppingEmpty:
    'Lista vuota: aggiungi un articolo qui sopra oppure direttamente dalla scheda di un prodotto.',
  shoppingClearChecked: 'Rimuovi presi',
  shoppingToBuySection: 'Da prendere',
  shoppingCheckedSection: 'Nel carrello',
  shoppingSyncTitle: 'Condivisione famiglia (Supabase)',
  shoppingSyncSubtitle:
    'Sincronizza solo la lista della spesa tra più telefoni usando lo stesso codice famiglia.',
  shoppingSyncCodeLabel: 'Codice famiglia',
  shoppingSyncCodePlaceholder: 'Es. OKTO-4829',
  shoppingSyncGenerate: 'Genera codice',
  shoppingSyncSaveAndSync: 'Sincronizza ora',
  shoppingSyncInvalidCode:
    'Inserisci un codice valido nel formato OKTO-XXXX (es. OKTO-4829).',
  shoppingSyncStatusSynced: 'Lista sincronizzata con il cloud.',
  shoppingSyncStatusUnconfigured:
    'Modalità solo locale attiva (configura Supabase in .env per sincronizzare tra più telefoni).',
  shoppingSyncStatusError:
    'Sincronizzazione non riuscita. La lista resta comunque salvata offline sul telefono.',
  shoppingSyncDisconnect: 'Scollega',
} as const;

export type TranslationKey = keyof typeof it;

const en: Record<TranslationKey, string> = {
  appName: 'OkToEat',
  tagline: 'Your clear, fast shopping ally for the whole family.',
  homeGreeting: 'Ready to shop?',
  scanButton: 'Scan product',
  scanSubtitle: 'Point at a barcode or enter it manually',
  bentoProfilesTitle: 'Family profiles',
  bentoOfflineTitle: 'Offline mode',
  bentoVerdictTitle: 'Safety traffic light',
  verdictDanger: 'Contains allergen',
  verdictWarning: 'Possible traces or unclear',
  verdictSafe: 'No allergen detected',
  safetyNotice:
    'Green never means 100% safe: always double-check the physical label, especially for severe allergies.',
  preferencesTitle: 'Appearance, language & guide',
  themeLabel: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  languageLabel: 'Language',

  // Entrance — 4 swipeable slides + Replay
  introSkipButton: 'Skip',
  introNextButton: 'Next',
  introStartPrivacyButton: 'Continue to privacy',
  introFinishReplayButton: 'Back to app',
  introSlide1Title: 'Scan the barcode',
  introSlide1Body:
    'Point at the package in the aisle: Oki checks the ingredients in a moment, even when store signal is weak.',
  introSlide2Title: 'A profile for everyone',
  introSlide2Body:
    'Add each family member with their own allergies, intolerances, and cross-contamination preferences.',
  introSlide3Title: 'Clear results at a glance',
  introSlide3Body:
    'Red, yellow, or green always paired with an icon and clear reason: see at once who can eat it and why.',
  introSlide4Title: 'Always check the physical label',
  introSlide4Body:
    'OkToEat is a shopping aid, not a 100% guarantee. Always verify ingredients on the physical package, especially for severe allergies.',
  homeReplayIntroButton: 'Replay intro',
  homeReplayIntroHint: 'Watch the OkToEat welcome tour again',

  // Phase 3 — Onboarding & GDPR (consent text unchanged)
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
  homeProfilesCountEmpty: 'Tap to add your first',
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
  homeOfflineCountEmpty: 'Empty so far · Scan to save offline',
  homeOfflineCountSingle: '1 product ready offline',
  homeOfflineCountPlural: 'products ready offline',
  scannerTitle: 'Barcode scanner',
  scannerHint: 'Align the barcode inside the frame',
  scannerTorchOn: 'Torch ON',
  scannerTorchOff: 'Torch',
  scannerManualButton: 'Barcode',
  scannerOcrButton: 'Label',
  scannerPermissionTitle: 'Camera access needed',
  scannerPermissionBody:
    'OkToEat uses the camera to scan barcodes and photograph ingredient labels.',
  scannerPermissionButton: 'Allow camera',
  scannerManualTitle: 'Enter barcode',
  scannerManualSubtitle: 'Type the 8–14 digits printed below the barcode.',
  scannerManualPlaceholder: 'E.g. 8000500310427',
  scannerManualSearch: 'Look up product',
  scannerInvalidBarcode: 'Enter a valid barcode (8 to 14 digits).',
  productLoading: 'Oki is checking ingredients on Open Food Facts...',
  productSourceOnline: 'Open Food Facts · Online',
  productSourceCache: 'Local cache · Offline',
  productSourceOcr: 'OCR Label · Verified',
  productOfflineFallback:
    'No internet connection: showing the latest data saved on this phone.',
  productRefreshButton: 'Refresh',
  productBarcodeLabel: 'Barcode',
  productIngredientsTitle: 'Detected ingredients',
  productIngredientsMissingTitle: 'Missing or incomplete ingredients',
  productIngredientsMissingBody:
    'Available data does not include the full ingredient list. For safety, this product can never get a green light. Photograph the label below to analyze it.',
  productAllergensTagsTitle: 'Declared allergens (Open Food Facts)',
  productTracesTagsTitle: 'Declared possible traces',
  productNoneDeclared: 'None listed in tags',
  productNotFoundTitle: 'Not in the catalog yet',
  productNotFoundBody:
    'This barcode is not on Open Food Facts yet. Photograph the ingredient label so Oki can help you read and save it offline.',
  productNetworkErrorTitle: 'Connection unavailable',
  productNetworkErrorBody:
    'We could not reach Open Food Facts and this product is not saved offline yet. You can still scan the label with the camera or type it manually.',
  productRetryButton: 'Try again',
  productScanAnother: 'Scan another product',
  productOffAttribution:
    'Product data from Open Food Facts (ODbL license). Always double-check the physical label.',

  // Phase 5 — Allergen Engine & Family Verdicts (serious, clear tone)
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

  // Phase 6 — OCR Labels & Safe Alternatives
  productOcrActionButton: 'Photo label (OCR)',
  productOcrActionSubtitle:
    'Read ingredients from the package and confirm them',
  productOcrEditButton: 'Update from label photo',
  productOcrBannerTitle: 'OCR Label · Verified',
  productOcrBannerSubtitle: 'Saved in your offline personal catalog.',
  ocrScreenTitle: 'Label reader (OCR)',
  ocrCameraHint: 'Frame the ingredient list closely and in sharp focus',
  ocrTakePhotoButton: 'Snap',
  ocrTypeManuallyButton: 'Type manually',
  ocrManualShortButton: 'Manual',
  ocrProcessingTitle: 'Oki is reading the label...',
  ocrProcessingSubtitle:
    'Compressing photo and extracting the ingredient list.',
  ocrReviewTitle: 'Review & confirm text',
  ocrReviewSafetyBanner:
    'Always compare the extracted text with the physical label before analyzing: OCR can miss or misread words.',
  ocrAutoTrimmedHint:
    'We isolated only the ingredient list from the photo. If anything is missing, switch to full text.',
  ocrModeIngredients: 'Ingredients only',
  ocrModeFullText: 'Full OCR text',
  ocrProductNameLabel: 'Product name (optional)',
  ocrProductNamePlaceholder: 'E.g. Artisan biscuits, Sourdough bread...',
  ocrProductDefaultName: 'Product from label',
  ocrIngredientsLabel: 'Extracted ingredients (editable)',
  ocrIngredientsPlaceholder:
    'Type or fix the ingredients exactly as printed on the package...',
  ocrIngredientsRequiredError:
    'Please enter the ingredients before running the analysis.',
  ocrConfirmAnalyzeButton: 'Confirm & analyze allergens',
  ocrRetakeButton: 'Take another photo',
  ocrErrorNoText:
    'No readable text detected. Move closer with better lighting or type the ingredients manually below.',
  ocrErrorNetwork:
    'OCR service unreachable (check your connection). You can still type the ingredients manually below.',
  ocrErrorGeneric:
    'Automatic reading failed. Try a sharper photo or type the ingredients manually below.',
  alternativesTitle: 'Family-safe alternatives',
  alternativesSubtitle:
    'Products in the same category that score green for every profile.',
  alternativesLoading: 'Oki is looking for safe alternatives on Open Food Facts...',
  alternativesEmpty:
    'No fully green alternatives found in this category right now.',
  alternativesNetworkError:
    'Could not search alternatives right now. Check your connection and try again.',
  alternativesRetry: 'Retry search',
  alternativesGreenTag: 'Green for all*',
  alternativesSafetyNote:
    'Always double-check the physical label of any alternative product too.',

  // Phase 6.1 — Personal Catalog
  homeCatalogTitle: 'Personal & offline catalog',
  homeCatalogOpen: 'Open',
  homeCatalogOcrSingle: '1 OCR label',
  homeCatalogOcrPlural: 'OCR labels',
  catalogTitle: 'Personal catalog',
  catalogSubtitle:
    'Products saved offline on this device, including labels read via OCR.',
  catalogSearchPlaceholder: 'Search by name, brand, or barcode...',
  catalogFilterAll: 'All',
  catalogFilterOcr: 'OCR labels',
  catalogFilterOff: 'Open Food Facts',
  catalogEmptyAll:
    'Your pantry is empty so far. Scan your first product or photograph a label to get started.',
  catalogEmptyOcr:
    'No OCR labels saved yet. Photograph a product missing from Open Food Facts to add it here.',
  catalogEmptySearch: 'No products match your search.',
  catalogAddOcrButton: 'Add from label (OCR)',
  catalogDeleteTitle: 'Remove from catalog?',
  catalogDeleteBody:
    'This product will be removed from local device storage.',

  // Phase 6.2 — Profile photos & OCR product cover photos
  profilePhotoButtonAdd: 'Add photo',
  profilePhotoButtonChange: 'Change photo',
  profilePhotoSheetTitle: 'Profile photo',
  profilePhotoSheetBody:
    'Choose how to set a photo for this family member (stored locally only).',
  photoTakeCamera: 'Take photo',
  photoChooseLibrary: 'Choose from library',
  photoRemove: 'Remove photo',
  photoPermissionDeniedTitle: 'Permission needed',
  photoPermissionDeniedBody:
    'Allow camera or photo library access in your phone settings to pick a photo.',
  photoPickError: 'Could not load this image. Please try again.',
  ocrProductPhotoLabel: 'Product photo (optional)',
  ocrProductPhotoHint:
    'Add a photo of the package to spot it easily in your personal catalog.',
  ocrProductPhotoAdd: 'Add product photo',
  ocrProductPhotoChange: 'Change photo',
  ocrProductPhotoSheetTitle: 'Product photo',
  ocrProductPhotoSheetBody:
    'Photograph the package or choose an image from your library.',

  // Phase 7 — History, Favorites, Shopping List & Supabase
  productFavoriteAdd: 'Add to favorites',
  productFavoriteSaved: 'Favorited',
  productAddToShopping: 'Add to shopping list',
  productAddedToShopping: 'In shopping list',
  catalogFilterFavorites: 'Favorites',
  catalogFilterHistory: 'Recent',
  catalogEmptyFavorites:
    'No favorites yet. Tap the heart on any approved product to find it right away here.',
  catalogEmptyHistory:
    'No recent scans yet. Scan your first barcode to get started.',
  homeShoppingTitle: 'Shopping list',
  homeShoppingEmpty: 'List empty · What shall we add?',
  homeShoppingSingle: '1 item to buy',
  homeShoppingPlural: 'items to buy',
  homeShoppingAllDone: 'All in the cart!',
  shoppingTitle: 'Shopping list',
  shoppingSubtitle:
    'Works offline too. Profiles and allergy data always stay only on your phone.',
  shoppingAddPlaceholder: 'E.g. Oat milk, apples, rice pasta...',
  shoppingEmpty:
    'Your list is empty: add an item above or directly from any product screen.',
  shoppingClearChecked: 'Clear checked',
  shoppingToBuySection: 'To buy',
  shoppingCheckedSection: 'In cart',
  shoppingSyncTitle: 'Family sharing (Supabase)',
  shoppingSyncSubtitle:
    'Sync only your shopping list across phones using the same family code.',
  shoppingSyncCodeLabel: 'Family code',
  shoppingSyncCodePlaceholder: 'E.g. OKTO-4829',
  shoppingSyncGenerate: 'Generate code',
  shoppingSyncSaveAndSync: 'Sync now',
  shoppingSyncInvalidCode:
    'Enter a valid code in the format OKTO-XXXX (e.g. OKTO-4829).',
  shoppingSyncStatusSynced: 'List synced with cloud.',
  shoppingSyncStatusUnconfigured:
    'Local-only mode active (configure Supabase in .env to sync across phones).',
  shoppingSyncStatusError:
    'Sync failed. Your list stays saved offline on this device.',
  shoppingSyncDisconnect: 'Disconnect',
};

export const translations: Record<Language, Record<TranslationKey, string>> = {
  it,
  en,
};
