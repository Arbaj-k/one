# One SMS Sync — Android companion

This companion app reads incoming SMS only after you sign in and explicitly enable capture. It filters UPI alerts locally and sends parsed transaction fields to the authenticated One account over HTTPS.

## Build
Open this folder in Android Studio (JDK 17, Android SDK 35), or run `gradle :app:assembleDebug`.
APK: `app/build/outputs/apk/debug/app-debug.apk`.

## Install directly on Android
Download `One-SMS-Sync-1.0.3.apk` from the latest **One SMS Sync** GitHub Release, open it from Downloads, and tap Install. If Android asks, allow your browser or Files app to install unknown apps, then return to the APK and retry. Requires Android 8.0 (API 26) or newer.\n\nThis CI build is debug-signed. Android blocks updates when an already-installed copy was signed with a different key. If that happens, uninstall the older One SMS Sync copy and install this APK again; uninstalling removes that app's local data.\n\nAfter installation, open One SMS Sync and sign in using the same One account. SMS capture is optional; grant SMS permission only if you choose to enable it.

## Privacy
- No inbox scan or SMS body upload/storage.
- Only incoming messages containing UPI, an explicit debit/credit signal and a currency amount are considered.
- OTPs and unrelated messages are ignored.
- SHA-256 fingerprints and UPI references prevent duplicate Money entries.\n- Parsed transactions are kept in encrypted app storage while offline and retried in the background when connectivity returns. Signing in again automatically resumes any queued transactions.
- Capture can be turned off or disconnected at any time.
- The app sends parsed transaction fields only over HTTPS to One's authenticated Supabase Edge Function.
- This is a personal sideload build. Google Play restricts SMS permissions and may require declaration/approval.

## Limitations
Bank SMS formats vary. Alerts without currency markers, UPI keyword, or clear debit/credit language are skipped rather than guessed. Validate entries in One Money after first use.


## Floating One assistant bubble

1. Install the Android companion app and sign in with the same One account.
2. Tap **Enable floating One bubble**.
3. Allow **Display over other apps** in Android settings.
4. Return to One SMS Sync and tap Enable again if needed. A small draggable One bubble appears above other apps.
5. Tap the bubble to open the compact Quick Note editor. Saving calls the authenticated `add_workspace_note` RPC and writes directly to the signed-in One workspace.
6. Stop the foreground notification/service to dismiss the bubble; Android may show a persistent notification while it is active.


## Automated release
The repository workflow builds the debug APK and publishes the `one-sms-sync-v1.0.3` GitHub release when Android companion sources change.
