package app.one.smscompanion
import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit
import java.net.HttpURLConnection
import java.net.URL

object OneApi {
    private const val BASE = "https://tcthrfpkydcmenxwajfg.supabase.co"
    private const val PUBLIC_KEY = "sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT"
    private const val PREFS = "one_secure_session"
    private fun prefs(context: Context) = EncryptedSharedPreferences.create(context, PREFS,
        MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    fun token(context: Context): String? = prefs(context).getString("access_token", null)
    fun saveSession(context: Context, access: String, refresh: String) { prefs(context).edit().putString("access_token", access).putString("refresh_token", refresh).apply() }
    fun clearSession(context: Context) { prefs(context).edit().clear().apply() }
    private suspend fun request(path: String, method: String, bearer: String? = null, body: JSONObject? = null): JSONObject = withContext(Dispatchers.IO) {
        val connection = (URL(BASE + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method; connectTimeout = 15000; readTimeout = 20000
            setRequestProperty("apikey", PUBLIC_KEY); setRequestProperty("Content-Type", "application/json")
            if (bearer != null) setRequestProperty("Authorization", "Bearer " + bearer)
            if (body != null) doOutput = true
        }
        try {
            if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val status = connection.responseCode
            val stream = if (status in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (status !in 200..299) {
                val message = try { val error = JSONObject(text); error.optString("error").ifBlank { error.optString("msg").ifBlank { error.optString("message").ifBlank { "Request failed (" + status + ")" } } } } catch (_: Exception) { "Request failed (" + status + ")" }
                throw IllegalStateException(message)
            }
            if (text.isBlank()) JSONObject() else JSONObject(text)
        } finally { connection.disconnect() }
    }
    suspend fun login(context: Context, email: String, password: String) {
        val result = request("/auth/v1/token?grant_type=password", "POST", body = JSONObject().put("email", email).put("password", password))
        val access = result.optString("access_token"); val refresh = result.optString("refresh_token")
        if (access.isBlank()) throw IllegalStateException("One did not return a sign-in session.")
        saveSession(context, access, refresh)
    }
    private suspend fun refresh(context: Context): String {
        val refresh = prefs(context).getString("refresh_token", null) ?: throw IllegalStateException("Sign in again to One SMS Sync.")
        val result = request("/auth/v1/token?grant_type=refresh_token", "POST", body = JSONObject().put("refresh_token", refresh))
        val access = result.optString("access_token")
        val nextRefresh = result.optString("refresh_token")
        if (access.isBlank()) throw IllegalStateException("Your One session expired. Sign in again.")
        saveSession(context, access, nextRefresh.ifBlank { refresh })
        return access
    }
    suspend fun addQuickNote(context: Context, title: String, content: String) {
        var access = token(context) ?: throw IllegalStateException("Sign in to One first.")
        val note = JSONObject().put("id", "android-" + java.util.UUID.randomUUID().toString())
            .put("title", title.ifBlank { "Quick note" }).put("content", content)
            .put("subject", "Quick note").put("tags", "quick capture")
            .put("created", System.currentTimeMillis()).put("updated", System.currentTimeMillis())
        try { request("/rest/v1/rpc/add_workspace_note", "POST", access, JSONObject().put("note", note)) }
        catch (error: IllegalStateException) {
            if (!error.message.orEmpty().contains("401")) throw error
            access = refresh(context)
            request("/rest/v1/rpc/add_workspace_note", "POST", access, JSONObject().put("note", note))
        }
    }


    fun enqueueSync(context: Context, transactions: List<ParsedTransaction>) {
        if (transactions.isEmpty()) return
        val store = prefs(context)
        val queued = try { JSONArray(store.getString("pending_transactions", "[]")) } catch (_: Exception) { JSONArray() }
        val seen = mutableSetOf<String>()
        for (i in 0 until queued.length()) seen.add(queued.optJSONObject(i)?.optString("fingerprint").orEmpty())
        transactions.forEach { tx ->
            if (tx.fingerprint !in seen && queued.length() < 500) {
                queued.put(JSONObject().put("amount",tx.amount).put("direction",tx.direction)
                    .put("merchant",tx.merchant).put("upiReference",tx.upiReference)
                    .put("sender",tx.sender).put("transactionAt",tx.transactionAt).put("fingerprint",tx.fingerprint))
                seen.add(tx.fingerprint)
            }
        }
        store.edit().putString("pending_transactions",queued.toString()).apply()
        schedulePendingSync(context)
    }

    fun schedulePendingSync(context: Context) {
        val queued = try { JSONArray(prefs(context).getString("pending_transactions", "[]")) } catch (_: Exception) { JSONArray() }
        if (queued.length() == 0 || token(context).isNullOrBlank()) return
        val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val request = OneTimeWorkRequestBuilder<BankSmsSyncWorker>()
            .setConstraints(constraints)
            .setBackoffCriteria(androidx.work.BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork("one-bank-sms-sync", ExistingWorkPolicy.APPEND_OR_REPLACE, request)
    }

    suspend fun syncPending(context: Context): Boolean {
        val store = prefs(context)
        val queued = try { JSONArray(store.getString("pending_transactions", "[]")) } catch (_: Exception) { JSONArray() }
        if (queued.length() == 0) return true
        val batch = JSONArray()
        val count = minOf(50, queued.length())
        for (i in 0 until count) batch.put(queued.getJSONObject(i))
        val payload = JSONObject().put("transactions", batch)
        var access = token(context) ?: throw IllegalStateException("Sign in to One SMS Sync to send pending transactions.")
        val response = try { request("/functions/v1/bank-sms-sync", "POST", access, payload) }
        catch (error: IllegalStateException) {
            if (!error.message.orEmpty().contains("401")) throw error
            access = refresh(context)
            request("/functions/v1/bank-sms-sync", "POST", access, payload)
        }
        val results = response.optJSONArray("results") ?: throw IllegalStateException("One returned an incomplete sync response.")
        if (results.length() != count) throw IllegalStateException("One returned an incomplete sync response.")
        val accepted = mutableSetOf<String>()
        for (i in 0 until results.length()) {
            val item = results.optJSONObject(i) ?: continue
            if (item.optBoolean("accepted", false)) accepted.add(batch.getJSONObject(i).optString("fingerprint"))
        }
        val remaining = JSONArray()
        for (i in 0 until queued.length()) {
            val item = queued.getJSONObject(i)
            if (item.optString("fingerprint") !in accepted) remaining.put(item)
        }
        store.edit().putString("pending_transactions", remaining.toString()).apply()
        return remaining.length() == 0
    }

    suspend fun sync(context: Context, transactions: List<ParsedTransaction>): JSONObject {
        var access = token(context) ?: throw IllegalStateException("Sign in to One in the companion app first.")
        val array = JSONArray()
        transactions.forEach { tx -> array.put(JSONObject().put("amount", tx.amount).put("direction", tx.direction).put("merchant", tx.merchant).put("upiReference", tx.upiReference).put("sender", tx.sender).put("transactionAt", tx.transactionAt).put("fingerprint", tx.fingerprint)) }
        val payload = JSONObject().put("transactions", array)
        return try { request("/functions/v1/bank-sms-sync", "POST", access, payload) }
        catch (error: IllegalStateException) {
            if (!error.message.orEmpty().contains("401")) throw error
            access = refresh(context)
            request("/functions/v1/bank-sms-sync", "POST", access, payload)
        }
    }
}
