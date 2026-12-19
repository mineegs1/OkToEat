# OkToEat

**Demo Web Live:** https://oktoeat-six.vercel.app/onboarding

**OkToEat** è un'app mobile offline-first per controllare allergeni e intolleranze alimentari per tutta la famiglia in pochi secondi, pensata per essere usata con una mano sola in corsia.

## Funzionalità principali
- **Profili familiari multipli:** gestione dei 14 allergeni UE, lattosio e voci personalizzate, con 3 livelli di gravità (*Intolleranza*, *Allergia*, *Grave*), controllo tracce e foto profilo salvate solo in locale.
- **Scanner codice a barre & Open Food Facts:** scansione rapida con torcia, inserimento manuale del codice e cache locale SQLite per il funzionamento anche senza connessione.
- **Motore deterministico allergeni (IT/EN):** analisi basata su dizionario di sinonimi, derivati e codici E, distinzione latte vs lattosio, rilevamento residui delattosati, traduzione dei tag Open Food Facts e semaforo personalizzato per ogni familiare (*Rosso*, *Giallo*, *Verde* sempre con icona e motivazione).
- **Lettura etichette OCR & Catalogo personale:** fotografia della lista ingredienti con isolamento automatico, revisione obbligatoria prima dell'analisi, foto copertina opzionale e salvataggio nel catalogo offline.
- **Alternative sicure:** suggerimento automatico di prodotti della stessa categoria che risultano verdi per tutti i profili familiari.
- **Cronologia, Preferiti & Lista della spesa condivisa:** lista della spesa offline-first con semaforo live sui prodotti salvati e sincronizzazione cloud opzionale tra telefoni tramite **Supabase** e codice famiglia (`OKTO-XXXX`).
- **Identità "Oki l'Alleato":** splash animata, onboarding a 4 slide rivedibile dalle impostazioni, tema Chiaro/Scuro/Sistema, bilingue Italiano/Inglese e supporto screen reader.

## Privacy & Sicurezza (GDPR Art. 9)
- Tutti i dati sanitari (profili, allergie, intolleranze, foto, cronologia e catalogo personale) sono archiviati **esclusivamente in locale** tramite `expo-sqlite`.
- Consenso esplicito non saltabile all'avvio con caselle non preselezionate e cancellazione completa dei dati con un tocco.
- L'eventuale sincronizzazione Supabase riguarda **unicamente gli articoli della lista della spesa** associati al codice famiglia.
- **Avvertenza:** l'app è un supporto alla spesa, non un dispositivo medico; il risultato verde non garantisce mai la sicurezza al 100% e non sostituisce la lettura dell'etichetta fisica.

## Stack tecnico
- **Framework:** React Native + Expo SDK 58 + Expo Router (`src/app`) + TypeScript
- **Database locale:** `expo-sqlite` + `@react-native-async-storage/async-storage`
- **Cloud opzionale:** `@supabase/supabase-js` (Row Level Security su `family_code`)
- **Dati prodotto:** Open Food Facts API v2 (licenza ODbL)
- **Grafica & Font:** `react-native-svg`, `react-native-reanimated`, `expo-haptics`, Fredoka + Plus Jakarta Sans
- **Test automatici:** Vitest (24 test unitari su motore allergeni, OCR, alternative e merge sincronizzazione)

## Avvio locale

```bash
npm install
npx expo start

