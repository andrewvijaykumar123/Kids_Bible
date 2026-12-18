# Native iOS and Android packaging

Kids Bible uses dynamic routes and server functions, so the native apps are **Capacitor shells that load the deployed site** (`server.url` in `capacitor.config.json`). The web app stays the single source of truth, and the existing service worker provides offline reading.

## One-time setup

```bash
npm i -D @capacitor/cli @capacitor/core @capacitor/ios @capacitor/android
npx cap add ios
npx cap add android
npx cap sync
npx cap open ios      # Xcode, macOS only
npx cap open android  # Android Studio
```

Before the first build, confirm `appId` (reverse-domain, permanent once published) and `server.url` (the production origin). Keep `allowNavigation` limited to your own origin.

## Store requirements (kids)

- **Apple:** choose the *Kids Category*. It prohibits third-party analytics and ads and requires a parental gate before external links or purchases. Keep `NEXT_PUBLIC_ANALYTICS_URL` unset in the build used for Kids Category submission. Provide a privacy policy URL (`/privacy`).
- **Google Play:** complete the *Families* policy and Data safety form, and target the appropriate audience age groups. Do not enable analytics for child audiences without legal review.
- **Both:** the grownup space already uses a parental gate; any link leaving the app should open behind it. Review the AI helper disclosures.

## Recommended native plugins (add only when needed)

- `@capacitor/haptics` for native haptics, `@capacitor/local-notifications` for opt-in, grownup-scheduled reading reminders, and `@capacitor/app` for deep links to `/home`, `/stories/[slug]` and `/memory`.
- Background audio for narration needs the platform audio session configured (iOS *Audio, AirPlay and Picture in Picture* background mode; Android foreground media service) and the Media Session API metadata.

## What is not included

Icons, splash screens and store listings must be produced as assets (`@capacitor/assets` can generate sizes from one source image). Signing keys, store accounts and legal review are owned outside this repository.
