package app.one.android

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Base64
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.UUID

object OneApi {
    private const val BASE = "https://tcthrfpkydcmenxwajfg.supabase.co"
    private const val PUBLIC_KEY = "sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT"
    private const val PREFS = "one_android_session"
    private const val REDIRECT = "one://auth/callback"

    private fun prefs(context: Context) = EncryptedSharedPreferences.create(
        context, PREFS, MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)

    fun hasSession(context: Context) = !prefs(context).getString("access_token", null).isNullOrBlank()
    fun sessionPayload(context: Context): JSONObject? {
        val store = prefs(context)
        val access = store.getString("access_token", null) ?: return null
        val refresh = store.getString("refresh_token", null) ?: return null
        return JSONObject().put("access_token", access).put("refresh_token", refresh)
    }
    fun clearSession(context: Context) = prefs(context).edit().clear().apply()
    fun clearPendingOAuth(context: Context) {
        prefs(context).edit().remove("pkce_verifier").remove("oauth_started_at").apply()
    }
    private fun saveSession(context: Context, access: String, refresh: String) {
        prefs(context).edit().putString("access_token", access).putString("refresh_token", refresh).apply()
        clearPendingOAuth(context)
    }

    fun startGoogleSignIn(context: Context) {
        val verifierBytes = ByteArray(32).also { SecureRandom().nextBytes(it) }
        val verifier = Base64.encodeToString(verifierBytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        val challenge = Base64.encodeToString(
            MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray(Charsets.US_ASCII)),
            Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        prefs(context).edit().putString("pkce_verifier", verifier)
            .putLong("oauth_started_at", System.currentTimeMillis()).apply()
        val authorizeUrl = Uri.parse("$BASE/auth/v1/authorize").buildUpon()
            .appendQueryParameter("provider", "google")
            .appendQueryParameter("redirect_to", REDIRECT)
            .appendQueryParameter("code_challenge", challenge)
            .appendQueryParameter("code_challenge_method", "s256")
            .build()
        context.startActivity(Intent(Intent.ACTION_VIEW, authorizeUrl).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    suspend fun completeGoogleSignIn(context: Context, callback: Uri) {
        callback.getQueryParameter("error_description")?.let { throw IllegalStateException(it) }
        callback.getQueryParameter("error")?.let { throw IllegalStateException("Google sign-in failed: $it") }
        val code = callback.getQueryParameter("code")
            ?: throw IllegalStateException("Google did not return an authorization code.")
        val store = prefs(context)
        val startedAt = store.getLong("oauth_started_at", 0L)
        if (startedAt == 0L || System.currentTimeMillis() - startedAt > 10 * 60 * 1000L)
            throw IllegalStateException("Google sign-in expired. Please try again.")
        val verifier = store.getString("pkce_verifier", null)
            ?: throw IllegalStateException("Secure sign-in verifier is missing. Please try again.")
        val result = request("/auth/v1/token?grant_type=pkce", "POST",
            body = JSONObject().put("auth_code", code).put("code_verifier", verifier))
        val access = result.optString("access_token")
        val refresh = result.optString("refresh_token")
        if (access.isBlank() || refresh.isBlank())
            throw IllegalStateException("One did not return a valid Google sign-in session.")
        saveSession(context, access, refresh)
    }

    suspend fun restoreSession(context: Context): Boolean {
        val refresh = prefs(context).getString("refresh_token", null) ?: return false
        return try {
            val result = request("/auth/v1/token?grant_type=refresh_token", "POST",
                body = JSONObject().put("refresh_token", refresh))
            val access = result.optString("access_token")
            val nextRefresh = result.optString("refresh_token")
            if (access.isBlank() || nextRefresh.isBlank()) false
            else { saveSession(context, access, nextRefresh); true }
        } catch (error: IllegalStateException) {
            val message = error.message.orEmpty()
            if (message.contains("(400)") || message.contains("(401)")) false else throw error
        }
    }

    private suspend fun freshToken(context: Context): String {
        val refresh = prefs(context).getString("refresh_token", null)
            ?: throw IllegalStateException("Your session expired. Sign in with Google again.")
        val result = request("/auth/v1/token?grant_type=refresh_token", "POST",
            body = JSONObject().put("refresh_token", refresh))
        val access = result.optString("access_token")
        val nextRefresh = result.optString("refresh_token").ifBlank { refresh }
        if (access.isBlank()) throw IllegalStateException("Your One session expired. Sign in with Google again.")
        saveSession(context, access, nextRefresh)
        return access
    }

    private suspend fun request(path: String, method: String, bearer: String? = null, body: JSONObject? = null): JSONObject =
        withContext(Dispatchers.IO) {
            val connection = (URL(BASE + path).openConnection() as HttpURLConnection).apply {
                requestMethod = method; connectTimeout = 15000; readTimeout = 20000
                setRequestProperty("apikey", PUBLIC_KEY); setRequestProperty("Content-Type", "application/json")
                if (bearer != null) setRequestProperty("Authorization", "Bearer $bearer")
                if (body != null) doOutput = true
            }
            try {
                if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
                val status = connection.responseCode
                val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                val raw = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (status !in 200..299) {
                    val message = try { JSONObject(raw).optString("msg", JSONObject(raw).optString("message", "Request failed ($status)")) }
                    catch (_: Exception) { "Request failed ($status)" }
                    throw IllegalStateException(message)
                }
                if (raw.isBlank()) JSONObject() else JSONObject(raw)
            } finally { connection.disconnect() }
        }

    suspend fun addQuickNote(context: Context, title: String, content: String) {
        var access = prefs(context).getString("access_token", null)
            ?: throw IllegalStateException("Sign in with Google to One first.")
        val now = System.currentTimeMillis()
        val note = JSONObject().put("id", "android-" + UUID.randomUUID())
            .put("title", title.ifBlank { "Quick note" }).put("content", content)
            .put("subject", "Quick note").put("tags", "quick capture").put("created", now).put("updated", now)
        try { request("/rest/v1/rpc/add_workspace_note", "POST", access, JSONObject().put("note", note)) }
        catch (error: IllegalStateException) {
            if (!error.message.orEmpty().contains("401")) throw error
            access = freshToken(context)
            request("/rest/v1/rpc/add_workspace_note", "POST", access, JSONObject().put("note", note))
        }
    }
}
