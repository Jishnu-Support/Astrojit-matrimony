# Astrojit Mobile App (Android & iOS via Capacitor)

Isolated native mobile wrapper for **Astrojit** that shares 100% of the website's Vedic Astrology features and connects to the exact same backend & database, without modifying `../frontend/`.

## Folder Structure

```
astrojit/
├── backend/   ← Shared Node/Express API & Database
├── frontend/  ← Website UI (untouched)
└── mobile/    ← Dedicated Capacitor Native Android (and future iOS) project
    ├── android/          ← Native Android Studio / Gradle project
    ├── assets/           ← Branded Astrojit icon & maroon/gold splash source PNGs
    ├── scripts/          ← Automated web build, asset generator, and APK/AAB build scripts
    ├── src/              ← Isolated native bridge (StatusBar, Back Button, Meet/WhatsApp, Print, Share)
    ├── www/              ← Generated mobile web bundle (gitignored)
    ├── release-output/   ← Built Astrojit-debug.apk / Astrojit-release.aab
    └── .env              ← Backend API URL (default: https://api.astrojit.co.in/api)
```

## Switching Backend API URL

By default, `mobile/.env` points to:

```env
VITE_API_BASE=https://api.astrojit.co.in/api
```

To test against a local backend on your PC without editing `.env`, create `mobile/.env.local`:

```env
# Android Emulator
VITE_API_BASE=http://10.0.2.2:5000/api

# Or Physical Phone on same Wi-Fi
# VITE_API_BASE=http://192.168.1.100:5000/api
```

## Commands

Run from `astrojit/mobile/`:

```bash
# 1. Build web bundle from ../frontend + native bridge into mobile/www
npm run build:web

# 2. Sync web bundle & native plugins into android/
npm run sync

# 3. Build testable Android APK -> mobile/release-output/Astrojit-debug.apk
npm run android:apk

# 4. Build Google Play Store AAB -> mobile/release-output/Astrojit-release.aab
npm run android:aab

# 5. Open in Android Studio (for release signing / emulator / Play Store upload)
npm run android:open
```

## Adding iOS Later (on macOS or Codemagic/GitHub Actions)

```bash
npm install @capacitor/ios
npx cap add ios
npm run build:web
npx cap sync ios
npx @capacitor/assets generate --ios --iconBackgroundColor '#7A1A22' --splashBackgroundColor '#7A1A22'
npx cap open ios
```
