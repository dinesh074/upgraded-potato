# Convoy on mobile — direct install (no Play Store)

Convoy ships to phones the **Dream11 way**: a thin native shell (built with
[Capacitor](https://capacitorjs.com/)) wraps your live HTTPS site, and you hand
out the **APK from your own `/download` page**. iPhone users install the PWA via
**Add to Home Screen**. No app-store review, no policy hoops.

There are three layers — pick what you need:

| Layer | Who it's for | What you ship |
| --- | --- | --- |
| **PWA** (already wired) | Everyone, instantly | `Add to Home Screen` from the browser |
| **Android APK** (Capacitor) | Android users | `convoy.apk` on your download page |
| **iOS** | iPhone users | PWA today · TestFlight/IPA later |

---

## 0. Prerequisites (one-time)

- **Deploy the web app to HTTPS** (Vercel, Render, your own host). Note the URL,
  e.g. `https://app.yourcompany.com`. Capacitor loads this URL inside the app.
- **Node 18+** (already installed).
- For building the APK: **Android Studio** + JDK 17 (the Android SDK ships with it).
- Optional for icons: this repo already includes `assets/icon.svg` as the source.

---

## 1. Install Capacitor

```powershell
npm install
```

`@capacitor/core`, `@capacitor/cli` and `@capacitor/android` are already listed in
`package.json`, and `capacitor.config.ts` is committed.

---

## 2. Point the shell at your deployed site

Edit **`capacitor.config.json`** and set `server.url` to your HTTPS site:

```json
{ "server": { "url": "https://app.yourcompany.com" } }
```

Then apply it:

```powershell
npm run mobile:sync
```

> The APK contains **no app code** — it always loads the live site, so every web
> deploy instantly updates the app. (Add native plugins later for offline/GPS.)

---

## 3. Android project

The native **`android/`** project is already generated in this repo. If you ever
need to recreate it from scratch:

```powershell
npm run mobile:add:android   # = npx cap add android
npm run mobile:sync          # copies config + plugins into the native project
```


---

## 4. Brand the app icon (optional but recommended)

```powershell
npm install -D @capacitor/assets
npm run mobile:assets        # generates launcher icons + splash from assets/icon.svg
```

---

## 5. Build the APK

### Debug APK (for quick internal sharing)

```powershell
npm run mobile:apk:debug
# output: android/app/build/outputs/apk/debug/app-debug.apk
```

### Signed release APK (what you actually distribute)

1. Create a keystore **once** (keep it safe — you need it for every update):

   ```powershell
   keytool -genkey -v -keystore convoy.keystore -alias convoy -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Add signing config to `android/app/build.gradle` (or `android/keystore.properties`),
   then:

   ```powershell
   npm run mobile:apk:release
   # output: android/app/build/outputs/apk/release/app-release.apk
   ```

---

## 6. Host it on the download page

1. Rename the signed APK to `convoy.apk`.
2. Drop it at **`public/downloads/convoy.apk`** (or upload to a CDN and set
   `NEXT_PUBLIC_APK_URL` to that link).
3. Re-deploy. The **/download** page's “Download APK” button now serves it.

Share the link: `https://app.yourcompany.com/download`.

---

## 7. iPhone / iPad

- **Today:** send users to `/download` → they tap **Share → Add to Home Screen**
  in Safari. It opens full-screen with the Convoy icon (already configured via the
  web manifest + `apple-icon`).
- **Native IPA later:** `npm run mobile:add:ios` (on a Mac) and distribute via
  **TestFlight** or an enterprise/Ad-Hoc profile. iOS does **not** allow open APK-style
  sideloading, so TestFlight is the closest equivalent.

---

## 8. Releasing an update

- **Web/UI change:** just deploy the site — the app loads it on next open. No new APK.
- **Native change** (new plugin, icon, app name): rebuild the APK (steps 5–6) and
  bump `versionCode`/`versionName` in `android/app/build.gradle`.

---

## 9. Going further (when you need true native)

The backend (Supabase auth, RLS, Realtime, Storage, OTP/SOS RPCs) already works
from native. Add Capacitor plugins only where the web can't reach:

- `@capacitor/geolocation` + a background-location plugin → driver GPS while locked.
- `@capacitor/push-notifications` (FCM/APNs) → trip assignments & SOS alerts.
- `@capacitor/app` / `@capacitor/network` → deep links & offline handling.

When switching to packaged (offline) web assets instead of a remote URL, move
Server Actions / route handlers to **Supabase Edge Functions or RPC** and use the
token-based Supabase client (secure storage) instead of cookie auth.

---

## Troubleshooting

- **White screen in the app** → `CONVOY_APP_URL` is wrong/not HTTPS, or the site
  blocks embedding. Confirm the URL opens in a mobile browser.
- **“App not installed”** on Android → enable install from this source, or the APK
  isn't signed consistently with the previous version.
- **Login doesn't persist** → ensure the site is HTTPS (Supabase cookies need a
  secure context).

