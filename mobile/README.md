# AurumWatch LK mobile app

Expo (React Native) app for Android and iOS. It reads the public API at
`https://aurumwatchlk.vercel.app/api/v1/summary`, so it always shows the data
the cloud pipeline published, and keeps the last copy for offline use.

Screens: live prices and 22K chart, gold shops, business tools (piece price,
old gold exchange, converter), stock risk and model comparison, settings with
price-alert notifications.

## Run on your phone

1. Install **Expo Go** from the Play Store or App Store.
2. From this folder: `npm install`, then `npx expo start`.
3. Scan the QR code with Expo Go (Android) or the Camera app (iOS).

## Build an installable app

`npx eas-cli@latest build -p android --profile preview` builds an APK in the
cloud (needs a free Expo account). Use `-p ios` for an iOS build.
