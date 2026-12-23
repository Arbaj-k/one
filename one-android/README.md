# One Android

A clean native Android app for the One productivity workspace, separate from `android-sms-companion`.

## Current scope
- Sign in with an existing One account using Supabase Auth.
- Store access and refresh tokens with AndroidX EncryptedSharedPreferences.
- Add a resizable Android home-screen **One Quick Note** widget.
- Tap the widget to open a note composer; saving uses the authenticated `add_workspace_note` RPC.
- No SMS reading, bank SMS sync, floating overlay, contacts, call log, or notification permission.

## Build
Requires JDK 17, Android SDK 35 and Gradle 8.9:
```sh
gradle --no-daemon :app:assembleDebug
```
APK: `app/build/outputs/apk/debug/app-debug.apk`.

## Install and add widget
1. Install the APK and sign in using the same account as One web.
2. Long-press an empty area of the Android home screen.
3. Open **Widgets**, find **One**, then drag **One Quick Note** onto the home screen.
4. Resize it if desired. Tap **New quick note** to save to your One workspace.

This is a debug-signed testing build. A production release requires a separately managed signing key.
