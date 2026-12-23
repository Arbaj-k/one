package app.one.android

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID

object OneApi {
    private const val BASE = "https://tcthrfpkydcmenxwajfg.supabase.co"
    private const val PUBLIC_KEY = "sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT"
    private const val PREFS = "one_android_session"
    private fun prefs(context: Context) = EncryptedSharedPreferences.create(
        context, PREFS, MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    fun hasSession(context: Context) = !prefs(context).getString("access_token", null).isNullOrBlank()
    fun clearSession(context: Context) = prefs(context).edit().clear().apply()
    private fun saveSession(context: Context, access: String, refresh: String) {
        prefs(context).edit().putString("access_token", access).putString("refresh_token", refresh).apply()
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
    suspend fun login(context: Context, email: String, password: String) {
        val result = request("/auth/v1/token?grant_type=password", "POST",
            body = JSONObject().put("email", email).put("password", password))
        val access = result.optString("access_token"); val refresh = result.optString("refresh_token")
        if (access.isBlank() || refresh.isBlank()) throw IllegalStateException("One did not return a valid sign-in session.")
        saveSession(context, access, refresh)
    }
    private suspend fun freshToken(context: Context): String {
        val refresh = prefs(context).getString("refresh_token", null)
            ?: throw IllegalStateException("Your session expired. Sign in again.")
        val result = request("/auth/v1/token?grant_type=refresh_token", "POST",
            body = JSONObject().put("refresh_token", refresh))
        val access = result.optString("access_token")
        val nextRefresh = result.optString("refresh_token").ifBlank { refresh }
        if (access.isBlank()) throw IllegalStateException("Your One session expired. Sign in again.")
        saveSession(context, access, nextRefresh)
        return access
    }
    suspend fun addQuickNote(context: Context, title: String, content: String) {
        var access = prefs(context).getString("access_token", null) ?: throw IllegalStateException("Sign in to One first.")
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
