# OkToEat — Diario dei Progressi

## Info progetto
- **Nome app:** OkToEat
- **Piattaforme:** iOS & Android (React Native 0.88.2 + React 19.3 + Expo SDK 58 + TypeScript 6.0)
- **Root Expo Router:** `src/app`
- **Stile grafico:** Stile 2 — Bento Tattile (light/dark, uso a una mano, accessibile)
- **Setup:** Windows + iPhone (Expo Go con login Expo) | Budget: 0 €
- **Backend previsto:** Supabase (free tier) + SQLite offline + Open Food Facts API v2

## Stato delle fasi
- [x] **Fase 1:** Preparazione del PC (Node v24.14.0, npm 11.9.0, Git, VS Code + ESLint/Prettier, Expo Go, GitHub)
- [x] **Fase 2:** Progetto base & Design System (Bento Tattile, tema chiaro/scuro/sistema, i18n IT/EN, componenti base)
- [x] **Fase 3:** Onboarding, Profili familiari & GDPR (`expo-sqlite`, consenso Art. 9 GDPR, 14 allergeni UE + lattosio + voci personalizzate, livelli gravità, tracce, cancellazione totale dati)
- [ ] **Fase 4:** Scanner codice a barre & Open Food Facts (prossima)
- [ ] **Fase 5:** Motore deterministico allergeni & test automatici
- [ ] **Fase 6:** OCR etichette & suggerimento alternative
- [ ] **Fase 7:** Cronologia, preferiti, lista spesa condivisa & Supabase
- [ ] **Fase 8:** Accessibilità, test finali, build APK & Portfolio GitHub

## Prossimo passo
- Avviare Fase 4: installare `expo-camera`, integrare scanner codici a barre con torcia + inserimento manuale, client API Open Food Facts v2 e cache offline in SQLite.
