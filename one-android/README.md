# One Android

A clean native Android app for the One productivity workspace, separate from `android-sms-companion`.

## Authentication

- Google-only sign-in through the same Supabase Auth project/provider used by One web.
- Native OAuth uses PKCE (`S256`) and returns through `one://auth/callback`.
- Access and refresh tokens are stored with AndroidX EncryptedSharedPreferences.
- The app refreshes the session when it starts; a valid session avoids repeated sign-in.
- Email/password sign-in is not offered in the Android app.

### One-time Supabase configuration

In Supabase Dashboard → Authentication → URL Configuration, add this exact value to **Redirect URLs**:

`one://auth/callback`

Keep the existing website redirect URLs. In Authentication → Providers → Google, keep Google enabled and use the same Google OAuth client configuration already used by One web. The Google OAuth consent configuration must allow the Supabase Auth callback URI:

`https://tcthrfpkydcmenxwajfg.supabase.co/auth/v1/callback`

No Google client secret or Supabase service-role key belongs in the Android app. The Android app uses only the existing Supabase publishable key.

## Current scope

- Android launcher shortcuts for **Tasks**, **Money**, **Notes**, and **Ask One**.
- Resizable Android home-screen widgets for **Tasks**, **Money**, **Notes**, **Focus**, and **Quick Note**.
- Tap the Quick Note widget to open a note composer; saving uses the authenticated `add_workspace_note` RPC.
- Long-press the One app icon to jump directly to Tasks, Money, Notes, or Ask One.
- The Android app opens the same One workspace and Google/Supabase account as the PWA; Ask One remains available in the web workspace.
- No SMS reading, bank SMS sync, floating overlay, contacts, call log, or notification permission.

## Build

Requires JDK 17, Android SDK 35 and Gradle 8.9:

```sh
gradle --no-daemon :app:assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`.

## Install and add widgets

1. Install the APK and tap **Continue with Google**.
2. Choose the same Google account you use for One web and complete consent.
3. Return to One; the app should show that your account is connected.
4. Long-press an empty area of the Android home screen.
5. Open **Widgets**, find **One**, then drag **One Quick Note** onto the home screen.
6. Add **One Tasks**, **One Money**, **One Notes** and **One Focus** separately from the Widgets picker.
7. Resize each widget. Task completion and Focus controls work directly on the home screen. Note and expense capture use a compact One entry screen.

A production release requires the separately managed Android signing key.
