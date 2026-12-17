# OkToEat — Diario dei Progressi

## Info progetto
- **Nome app:** OkToEat
- **Piattaforme:** iOS & Android (React Native 0.88.2 + React 19.3 + Expo SDK 58 + TypeScript 6.0)
- **Root Expo Router:** `src/app`
- **Stile grafico:** Stile 2 — Bento Tattile (light/dark, uso a una mano, accessibile)
- **Setup:** Windows + iPhone (Expo Go con login Expo) | Budget: 0 €
- **Backend:** Supabase (free tier) + SQLite offline + Open Food Facts API v2

## Stato delle fasi
- [x] **Fase 1:** Preparazione del PC (Node v24.14.0, npm 11.9.0, Git, VS Code + ESLint/Prettier, Expo Go, GitHub)
- [x] **Fase 2:** Progetto base & Design System (Bento Tattile, tema chiaro/scuro/sistema, i18n IT/EN, componenti base)
- [x] **Fase 3:** Onboarding, Profili familiari & GDPR (`expo-sqlite`, consenso Art. 9 GDPR, 14 allergeni UE + lattosio + voci personalizzate, livelli gravità, tracce, cancellazione totale dati)
- [x] **Fase 4:** Scanner codice a barre & Open Food Facts (`expo-camera` con torcia e inserimento manuale, API v2 con `User-Agent`, cache offline SQLite)
- [x] **Fase 5:** Motore deterministico allergeni & test automatici (dizionario sinonimi/derivati IT/EN, codici E, latte vs lattosio, residui delattosati, traduzione tag OFF, rilevamento lingua reale etichetta, avviso modifiche non salvate, 14 test verdi con Vitest)
- [x] **Fase 6:** OCR etichette, Alternative sicure, Catalogo personale & Foto (`expo-image-manipulator` + `expo-image-picker`, Strategy Pattern OCR con conferma obbligatoria e filtro intelligente lista ingredienti, ricerca alternative CDN filtrate su tutta la famiglia con controllo qualità lista ingredienti, catalogo personale offline con filtri/ricerca, foto profili e copertine prodotti OCR salvate in SQLite, 22 test verdi con Vitest)
- [x] **Fase 7:** Cronologia, preferiti, lista spesa condivisa & Supabase (cronologia scansioni, prodotti preferiti, lista spesa offline-first con semaforo famiglia live, sincronizzazione opzionale via Supabase con codice famiglia `OKTO-XXXX`, 24 test verdi con Vitest)
- [ ] **Fase 8:** Accessibilità, test finali, build APK & Portfolio GitHub (prossima)

## Prossimo passo
- Avviare Fase 8: rifinitura accessibilità, documentazione portfolio (`README.md`, `.env.example`, `supabase/schema.sql`), configurazione build APK Android (EAS) e preparazione al successivo supporto Web/PWA su Vercel.
