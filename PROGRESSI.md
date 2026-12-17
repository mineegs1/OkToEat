# OkToEat — Diario dei Progressi

## Info progetto
- **Nome app:** OkToEat ("Oki l'Alleato")
- **Piattaforme:** iOS & Android (React Native 0.88.2 + React 19.3 + Expo SDK 58 + TypeScript 6.0)
- **Root Expo Router:** `src/app`
- **Identità & Design System:** Oki l'Alleato — palette Indaco/Ottanio (chiaro/scuro), font Fredoka + Plus Jakarta Sans, card e pulsanti tattili, mascotte vettoriale Oki, semaforo sicurezza accessibile
- **Setup:** Windows + iPhone (Expo Go) | Budget: 0 €
- **Backend:** Supabase (free tier, sola lista spesa condivisa) + SQLite offline + Open Food Facts API v2

## Stato delle fasi
- [x] **Fase 1:** Preparazione del PC (Node, npm, Git, VS Code, Expo Go, GitHub)
- [x] **Fase 2:** Progetto base & Design System (tema chiaro/scuro/sistema, i18n IT/EN, componenti base)
- [x] **Fase 3:** Onboarding, Profili familiari & GDPR (`expo-sqlite`, consenso Art. 9 GDPR, 14 allergeni UE + lattosio + voci personalizzate, gravità, tracce, cancellazione totale dati)
- [x] **Fase 4:** Scanner codice a barre & Open Food Facts (`expo-camera`, torcia, inserimento manuale, cache offline SQLite)
- [x] **Fase 5:** Motore deterministico allergeni & test automatici (sinonimi IT/EN, codici E, latte vs lattosio, residui delattosati, rilevamento lingua etichetta)
- [x] **Fase 6:** OCR etichette, Alternative sicure, Catalogo personale & Foto (conferma obbligatoria OCR, filtro ingredienti, foto profili e copertine prodotti)
- [x] **Fase 7:** Cronologia, preferiti, lista spesa condivisa & Supabase (codice famiglia `OKTO-XXXX`, merge offline/cloud, 24 test verdi con Vitest)
- [x] **Restyling Identità & Ingresso ("Oki l'Alleato"):** tema unico, font Fredoka + Plus Jakarta Sans, mascotte SVG Oki, splash animata, 4 slide introduttive + GDPR ridisegnato + "Rivedi presentazione", restyling completo di tutte le schermate
- [ ] **Fase 8:** Portfolio GitHub, icona app nativa (`app.json`), accessibilità finale & build APK Android (in corso)
- [ ] **Extra finale:** Supporto Web/PWA su Vercel

## Prossimo passo
- Completare i file Portfolio (`README.md`, `.env.example`, `supabase/schema.sql`), configurare icona/splash in `app.json`, fare il check accessibilità/lint finale e preparare `eas.json` per l'APK Android.
