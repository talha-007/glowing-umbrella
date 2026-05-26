# Running HMS with Expo Go

## Why you saw “requires a newer version of Expo Go”

HMS was initially on **Expo SDK 56**. Expo Go for SDK 56 is **not** on the Google Play Store yet (May 2026). The Play Store app is older, so it cannot open an SDK 56 project.

**HMS is now on Expo SDK 54**, which matches the Expo Go version on the Play Store.

## Steps

1. **Update Expo Go** from the [Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) (latest version).
2. Stop the dev server (Ctrl+C), then:

```bash
cd mobile
npx expo start --clear
```

If you see `Unable to resolve "@babel/runtime/helpers/..."`, ensure `babel.config.js` exists, then:

```bash
cd mobile
npm install
npx expo start --clear
```

If you see `Unable to resolve "./LinkingContext.js"` from `@react-navigation/native`:

1. Do **not** set `unstable_enablePackageExports: false` globally in `metro.config.js` (it breaks React Navigation on Windows).
2. Clean install:

```bash
cd mobile
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
npx expo start --clear
```

3. Scan the QR code with Expo Go (Android) or the Camera app (iOS).

## If it still fails

- Uninstall Expo Go, reinstall from Play Store, then scan again.
- On the dev server press `s` → switch to **Tunnel** if phone and PC are on different networks.

## Option: stay on SDK 56 later

When you need SDK 56 features:

- Install Expo Go for SDK 56 on Android: https://expo.dev/go?sdkVersion=56&platform=android&device=true  
- Or run a **development build**: `npx expo run:android` (requires Android Studio).

## Emulator (no phone)

```bash
cd mobile
npx expo start --android
```

Requires Android Studio emulator configured.
