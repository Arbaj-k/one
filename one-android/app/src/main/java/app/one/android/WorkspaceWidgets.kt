package app.one.android

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.TypedValue
import android.widget.RemoteViews
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.util.UUID

internal object WidgetData {
    private const val BASE = "https://tcthrfpkydcmenxwajfg.supabase.co"
    private const val KEY = "sb_publishable_-PlVhv38rbHYFqsfvJ42AQ_S6-2A7JT"
    private val pendingQueueLock = Any()
    private fun prefs(c: Context) = EncryptedSharedPreferences.create(c, "one_android_session",
        MasterKey.Builder(c).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    private fun call(path: String, method: String, token: String, body: JSONObject? = null): String {
        val conn = (URL(BASE + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method; connectTimeout = 12000; readTimeout = 16000
            setRequestProperty("apikey", KEY); setRequestProperty("Authorization", "Bearer " + token)
            setRequestProperty("Content-Type", "application/json")
            if (body != null) { doOutput = true; setRequestProperty("Prefer", "return=representation") }
        }
        try {
            if (body != null) conn.outputStream.use { it.write(body.toString().toByteArray()) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val result = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (code !in 200..299) throw IllegalStateException("Sync failed (" + code + "). Open One and sign in again.")
            return result
        } finally { conn.disconnect() }
    }
    private suspend fun access(c: Context): String {
        val p = prefs(c)
        val current = p.getString("access_token", null) ?: throw IllegalStateException("Sign in to One first.")
        try {
            call("/auth/v1/user", "GET", current)
            return current
        } catch (_: Exception) {
            val refresh = p.getString("refresh_token", null)
                ?: throw IllegalStateException("Session expired. Open One and sign in again.")
            val conn = (URL(BASE + "/auth/v1/token?grant_type=refresh_token").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"; connectTimeout = 12000; readTimeout = 16000
                setRequestProperty("apikey", KEY); setRequestProperty("Content-Type", "application/json"); doOutput = true
            }
            val result = try {
                conn.outputStream.use { it.write(JSONObject().put("refresh_token", refresh).toString().toByteArray()) }
                val code = conn.responseCode
                val stream = if (code in 200..299) conn.inputStream else conn.errorStream
                val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (code !in 200..299) throw IllegalStateException("Session expired. Open One and sign in again.")
                JSONObject(text)
            } finally { conn.disconnect() }
            val next = result.optString("access_token")
            if (next.isBlank()) throw IllegalStateException("Session expired. Open One and sign in again.")
            p.edit().putString("access_token", next)
                .putString("refresh_token", result.optString("refresh_token").ifBlank { refresh }).apply()
            return next
        }
    }
    suspend fun snapshot(c: Context): Pair<JSONObject, Boolean> {
        val p = prefs(c)
        return try {
            val token = access(c)
            val uid = JSONObject(call("/auth/v1/user", "GET", token)).getString("id")
            val rows = JSONArray(call("/rest/v1/user_workspaces?select=workspace_data&user_id=eq." + uid, "GET", token))
            val data = if (rows.length() == 0) JSONObject() else rows.getJSONObject(0).optJSONObject("workspace_data") ?: JSONObject()
            val hadPendingActions = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")).length() > 0 }.getOrDefault(false)
            replay(c, token, uid)
            // Serialize the final cache decision with offline taps so a refresh cannot erase a new queued action.
            val latest = synchronized(pendingQueueLock) {
                val pendingNow = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")).length() > 0 }.getOrDefault(false)
                val snapshot = if (hadPendingActions || pendingNow) {
                    p.getString("widget_last_snapshot", data.toString())?.let { runCatching { JSONObject(it) }.getOrNull() } ?: data
                } else data
                p.edit().putString("widget_last_snapshot", snapshot.toString()).commit()
                snapshot
            }
            latest to false
        } catch (e: Exception) {
            val cached = p.getString("widget_last_snapshot", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
                ?: throw e
            cached to true
        }
    }
    private fun queue(c: Context, op: JSONObject) {
        synchronized(pendingQueueLock) {
            val p = prefs(c)
            val rows = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")) }.getOrDefault(JSONArray())
            rows.put(op)
            p.edit().putString("widget_pending_ops", rows.toString()).commit()
        }
    }
    private suspend fun replay(c: Context, token: String, uid: String) {
        val p = prefs(c)
        val queued = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")) }.getOrDefault(JSONArray())
        if (queued.length() == 0) return
        val rows = JSONArray(call("/rest/v1/user_workspaces?select=workspace_data,revision,schema_version&user_id=eq." + uid, "GET", token))
        if (rows.length() == 0) throw IllegalStateException("Open One once to finish cloud sync.")
        val row = rows.getJSONObject(0)
        val data = row.optJSONObject("workspace_data") ?: JSONObject()
        for (i in 0 until queued.length()) {
            val op = queued.getJSONObject(i)
            when (op.optString("type")) {
                "task_toggle" -> {
                    val tasks = data.optJSONArray("tasks") ?: JSONArray()
                    for (j in 0 until tasks.length()) {
                        val task = tasks.optJSONObject(j) ?: continue
                        if (task.optString("id") == op.optString("id")) {
                            task.put("done", op.optBoolean("done"))
                            task.put("updated", op.optLong("updated"))
                            break
                        }
                    }
                    data.put("tasks", tasks)
                }
                "task_complete" -> {
                    val tasks = data.optJSONArray("tasks") ?: JSONArray()
                    val patch = op.optJSONObject("changes") ?: JSONObject()
                    for (j in 0 until tasks.length()) {
                        val task = tasks.optJSONObject(j) ?: continue
                        if (task.optString("id") != op.optString("id")) continue
                        for (key in listOf("done", "due", "updated", "completedAt", "repeatAnchorDate",
                            "lastCompletedAt", "lastCompletedOccurrence", "completionCount", "snoozedUntil")) {
                            if (patch.has(key)) task.put(key, patch.get(key)) else if (key in listOf("completedAt", "snoozedUntil")) task.remove(key)
                        }
                        break
                    }
                    data.put("tasks", tasks)
                }
                "note_add" -> {
                    val notes = data.optJSONArray("notes") ?: JSONArray()
                    notes.put(op.getJSONObject("value")); data.put("notes", notes)
                }
                "expense_add" -> {
                    val expenses = data.optJSONArray("expenses") ?: JSONArray()
                    expenses.put(op.getJSONObject("value")); data.put("expenses", expenses)
                }
            }
        }
        val revision = row.optLong("revision", 1)
        val payload = JSONObject().put("workspace_data", data).put("revision", revision + 1)
            .put("schema_version", row.optInt("schema_version", 4)).put("updated_at", java.time.Instant.now().toString())
        val saved = JSONArray(call("/rest/v1/user_workspaces?user_id=eq." + uid + "&revision=eq." + revision, "PATCH", token, payload))
        if (saved.length() == 0) throw IllegalStateException("Workspace changed on another device. Pending actions kept for retry.")
        synchronized(pendingQueueLock) {
            val processed = (0 until queued.length()).mapNotNull { index ->
                queued.optJSONObject(index)?.let { op -> op.optString("opId").ifBlank { op.toString() } }
            }.toSet()
            val current = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")) }.getOrDefault(JSONArray())
            val remaining = JSONArray()
            for (index in 0 until current.length()) {
                val op = current.optJSONObject(index) ?: continue
                val key = op.optString("opId").ifBlank { op.toString() }
                if (key !in processed) remaining.put(op)
            }
            // Keep actions queued during this replay visible in the cached workspace snapshot.
            for (index in 0 until remaining.length()) {
                val op = remaining.optJSONObject(index) ?: continue
                if (op.optString("type") == "task_toggle" || op.optString("type") == "task_complete") {
                    val taskRows = data.optJSONArray("tasks") ?: JSONArray()
                    val changes = op.optJSONObject("changes")
                    for (taskIndex in 0 until taskRows.length()) {
                        val task = taskRows.optJSONObject(taskIndex) ?: continue
                        if (task.optString("id") != op.optString("id")) continue
                        if (op.optString("type") == "task_toggle") {
                            task.put("done", op.optBoolean("done")).put("updated", op.optLong("updated"))
                        } else if (changes != null) {
                            for (key in listOf("done", "due", "updated", "completedAt", "repeatAnchorDate",
                                "lastCompletedAt", "lastCompletedOccurrence", "completionCount", "snoozedUntil")) {
                                if (changes.has(key)) task.put(key, changes.get(key))
                                else if (key == "completedAt" || key == "snoozedUntil") task.remove(key)
                            }
                        }
                        break
                    }
                    data.put("tasks", taskRows)
                }
            }
            val editor = p.edit().putString("widget_last_snapshot", data.toString())
            if (remaining.length() == 0) editor.remove("widget_pending_ops")
            else editor.putString("widget_pending_ops", remaining.toString())
            editor.commit()
        }
    }
    private fun completeTaskForWidget(task: JSONObject, now: Long, today: LocalDate) : JSONObject {
        val rule = task.optString("repeatRule", "none")
        val changes = JSONObject().put("updated", now)
        if (rule != "none" && task.optString("due").matches(Regex("\\d{4}-\\d{2}-\\d{2}"))) {
            val due = LocalDate.parse(task.optString("due"))
            val anchorDay = task.optString("repeatAnchorDate", task.optString("due")).takeLast(2).toIntOrNull() ?: due.dayOfMonth
            var next = when (rule) {
                "daily" -> due.plusDays(1)
                "weekly" -> due.plusWeeks(1)
                "monthly" -> java.time.YearMonth.from(due).plusMonths(1).atDay(minOf(anchorDay, java.time.YearMonth.from(due).plusMonths(1).lengthOfMonth()))
                else -> due
            }
            if (rule == "daily" || rule == "weekly") {
                val step = if (rule == "daily") 1L else 7L
                if (!next.isAfter(today)) {
                    val gap = java.time.temporal.ChronoUnit.DAYS.between(next, today)
                    next = next.plusDays((gap / step + 1) * step)
                }
            } else if (rule == "monthly") {
                var guard = 0
                while (!next.isAfter(today) && guard++ < 2400) {
                    val month = java.time.YearMonth.from(next).plusMonths(1)
                    next = month.atDay(minOf(anchorDay, month.lengthOfMonth()))
                }
            }
            changes.put("done", false).put("due", next.toString())
                .put("repeatAnchorDate", task.optString("repeatAnchorDate").ifBlank { task.optString("due") })
                .put("lastCompletedAt", now).put("lastCompletedOccurrence", due.toString())
                .put("completionCount", task.optInt("completionCount", 0) + 1)
            task.remove("completedAt")
            task.remove("snoozedUntil")
        } else {
            changes.put("done", true).put("completedAt", now)
        }
        task.put("done", changes.optBoolean("done")).put("updated", now)
        if (changes.has("due")) task.put("due", changes.getString("due"))
        for (key in listOf("repeatAnchorDate", "lastCompletedAt", "lastCompletedOccurrence", "completionCount")) {
            if (changes.has(key)) task.put(key, changes.get(key))
        }
        if (changes.has("completedAt")) task.put("completedAt", now)
        return changes
    }
    suspend fun toggleTaskOfflineFirst(c: Context, taskId: String) {
        require(taskId.isNotBlank()) { "Task is no longer available. Refresh and try again." }
        synchronized(pendingQueueLock) {
            val p = prefs(c)
            val data = p.getString("widget_last_snapshot", null)?.let {
                runCatching { JSONObject(it) }.getOrNull()
            } ?: throw IllegalStateException("No saved task list yet. Connect once and refresh the widget.")
            val tasks = data.optJSONArray("tasks") ?: JSONArray()
            val task = (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }
                .firstOrNull { it.optString("id") == taskId }
                ?: throw IllegalStateException("Task not found. Refresh the widget.")
            val changes = completeTaskForWidget(task, System.currentTimeMillis(), LocalDate.now())
            val queue = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")) }.getOrDefault(JSONArray())
            queue.put(JSONObject().put("opId", UUID.randomUUID().toString())
                .put("type", "task_complete").put("id", taskId).put("changes", changes))
            val committed = p.edit().putString("widget_last_snapshot", data.toString())
                .putString("widget_pending_ops", queue.toString()).commit()
            if (!committed) throw IllegalStateException("Could not save this task offline. Please try again.")
        }
    }
    suspend fun toggleTask(c: Context, taskId: String) {
        val cached = prefs(c).getString("widget_last_snapshot", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
        val tasks = cached?.optJSONArray("tasks") ?: JSONArray()
        val task = (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }.firstOrNull { it.optString("id") == taskId }
        val desired = !(task?.optBoolean("done") ?: false)
        try { mutate(c) { data ->
            val rows = data.optJSONArray("tasks") ?: JSONArray()
            for (i in 0 until rows.length()) {
                val item = rows.optJSONObject(i) ?: continue
                if (item.optString("id") == taskId) { item.put("done", desired); item.put("updated", System.currentTimeMillis()); break }
            }
            data.put("tasks", rows)
        } } catch (e: Exception) {
            val updated = System.currentTimeMillis()
            queue(c, JSONObject().put("type", "task_toggle").put("id", taskId).put("done", desired).put("updated", updated))
            cached?.let { data ->
                for (i in 0 until tasks.length()) {
                    val item = tasks.optJSONObject(i) ?: continue
                    if (item.optString("id") == taskId) { item.put("done", desired); item.put("updated", updated); break }
                }
                data.put("tasks", tasks)
                prefs(c).edit().putString("widget_last_snapshot", data.toString()).apply()
            }
        }
    }
    private suspend fun saveLocalFirst(c: Context, op: JSONObject, collection: String) {
        synchronized(pendingQueueLock) {
            val p = prefs(c)
            val data = p.getString("widget_last_snapshot", null)?.let {
                runCatching { JSONObject(it) }.getOrNull()
            } ?: JSONObject()
            val rows = data.optJSONArray(collection) ?: JSONArray()
            rows.put(op.getJSONObject("value"))
            data.put(collection, rows)
            val queue = runCatching { JSONArray(p.getString("widget_pending_ops", "[]")) }.getOrDefault(JSONArray())
            queue.put(op)
            val committed = p.edit().putString("widget_last_snapshot", data.toString())
                .putString("widget_pending_ops", queue.toString()).commit()
            if (!committed) throw IllegalStateException("Could not save locally. Please check device storage and try again.")
        }
        // If online, sync immediately. If offline or a revision conflict occurs, keep the encrypted queue.
        runCatching { snapshot(c) }
    }
    suspend fun addNote(c: Context, title: String, body: String) {
        require(body.isNotBlank()) { "Write something before saving." }
        val now = System.currentTimeMillis()
        val value = JSONObject().put("id", "android-" + UUID.randomUUID())
            .put("title", title.ifBlank { "Quick note" }).put("content", body)
            .put("subject", "Quick note").put("tags", "quick capture")
            .put("created", now).put("updated", now)
        saveLocalFirst(c, JSONObject().put("opId", UUID.randomUUID().toString())
            .put("type", "note_add").put("value", value), "notes")
    }
    suspend fun addExpense(c: Context, description: String, amount: Double) {
        require(amount.isFinite() && amount > 0) { "Enter an amount greater than zero." }
        val now = System.currentTimeMillis()
        val value = JSONObject().put("id", "android-" + UUID.randomUUID())
            .put("description", description.ifBlank { "Home screen expense" }).put("amount", amount)
            .put("category", "Other").put("kind", "expense").put("date", LocalDate.now().toString())
            .put("created", now).put("updated", now)
        saveLocalFirst(c, JSONObject().put("opId", UUID.randomUUID().toString())
            .put("type", "expense_add").put("value", value), "expenses")
    }
    private suspend fun mutate(c: Context, edit: (JSONObject) -> Unit) {
        val token = access(c)
        val uid = JSONObject(call("/auth/v1/user", "GET", token)).getString("id")
        repeat(3) {
            val rows = JSONArray(call("/rest/v1/user_workspaces?select=workspace_data,revision,schema_version&user_id=eq." + uid, "GET", token))
            if (rows.length() == 0) throw IllegalStateException("Open One once to finish cloud sync.")
            val row = rows.getJSONObject(0)
            val data = row.optJSONObject("workspace_data") ?: JSONObject()
            edit(data)
            val revision = row.optLong("revision", 1)
            val payload = JSONObject().put("workspace_data", data).put("revision", revision + 1)
                .put("schema_version", row.optInt("schema_version", 4))
                .put("updated_at", java.time.Instant.now().toString())
            val saved = JSONArray(call("/rest/v1/user_workspaces?user_id=eq." + uid + "&revision=eq." + revision,
                "PATCH", token, payload))
            if (saved.length() > 0) return
        }
        throw IllegalStateException("Workspace changed on another device. Please retry.")
    }
}

private fun widgetIntent(c: Context, action: String, taskId: String = ""): PendingIntent {
    val intent = Intent(c, WidgetActionReceiver::class.java).setAction(action).putExtra("taskId", taskId)
    return PendingIntent.getBroadcast(c, action.hashCode() + taskId.hashCode(), intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}
private fun renderWidget(c: Context, manager: AppWidgetManager, ids: IntArray, title: String, body: String,
                         actionLabel: String, action: PendingIntent, secondaryLabel: String = "", secondary: PendingIntent? = null) {
    ids.forEach { id ->
        val views = RemoteViews(c.packageName, R.layout.widget_workspace)
        val icon = when { title.contains("TASKS") -> "+"; title.contains("MONEY") -> "Rs"; title.contains("NOTES") -> "N"; else -> "F" }
        val label = title.substringAfter("·").trim().lowercase().replaceFirstChar { it.uppercase() }
        val options = manager.getAppWidgetOptions(id)
        val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
        val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
        val compact = width < 180 || height < 120
        views.setViewPadding(R.id.widget_icon, if (compact) 5 else 0, if (compact) 5 else 0, if (compact) 5 else 0, if (compact) 5 else 0)
        views.setTextViewTextSize(R.id.widget_icon, 0, if (compact) 18f else 22f)
        views.setTextViewTextSize(R.id.widget_title, 0, if (compact) 15f else 18f)
        views.setTextViewTextSize(R.id.widget_body, 0, if (compact) 12f else 14f)
        views.setTextViewTextSize(R.id.widget_action, 0, if (compact) 12f else 14f)
        views.setViewPadding(R.id.widget_body, 0, if (compact) 6 else 14, 0, if (compact) 4 else 8)
        views.setTextViewText(R.id.widget_icon, icon)
        views.setTextViewText(R.id.widget_title, label)
        val actionError = c.getSharedPreferences("one_widget_status", 0).getString("last_error", null)
        views.setTextViewText(R.id.widget_body, if (actionError.isNullOrBlank()) body else "$body\n⚠ $actionError")
        views.setTextViewText(R.id.widget_action, actionLabel)
        views.setOnClickPendingIntent(R.id.widget_action, action)
        views.setTextViewText(R.id.widget_secondary, secondaryLabel)
        if (secondary != null && !compact) views.setOnClickPendingIntent(R.id.widget_secondary, secondary)
        views.setViewVisibility(R.id.widget_secondary, if (compact || secondary == null) android.view.View.GONE else android.view.View.VISIBLE)
        views.setInt(R.id.widget_body, "setMaxLines", if (compact) 2 else 4)
        views.setContentDescription(R.id.widget_icon, "$label widget")
        views.setContentDescription(R.id.widget_action, actionLabel)
        views.setContentDescription(R.id.widget_secondary, secondaryLabel)
        manager.updateAppWidget(id, views)
    }
}
private fun redrawTasksFromEncryptedCache(c: Context) {
    val encrypted = EncryptedSharedPreferences.create(c, "one_android_session",
        MasterKey.Builder(c).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
    val data = encrypted.getString("widget_last_snapshot", null)?.let {
        runCatching { JSONObject(it) }.getOrNull()
    } ?: return
    val tasks = data.optJSONArray("tasks") ?: JSONArray()
    val open = (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }
        .filter { !it.optBoolean("done") }.sortedBy { it.optString("due", "9999") }.take(3)
    val pending = JSONArray(encrypted.getString("widget_pending_ops", "[]"))
    // The most recent queued state per task wins, including repeated offline taps.
    val latestPendingState = linkedMapOf<String, JSONObject>()
    for (index in 0 until pending.length()) {
        val op = pending.optJSONObject(index) ?: continue
        if (op.optString("type") == "task_toggle") latestPendingState[op.optString("id")] = op
    }
    val pendingCompleted = latestPendingState.values
        .filter { it.optBoolean("done") }
        .mapNotNull { op ->
            (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }
                .firstOrNull { it.optString("id") == op.optString("id") }
        }
        .take(2)
    val pendingLine = pendingCompleted.joinToString("\n") {
        "✓ " + it.optString("title", "Untitled task") + " · pending sync"
    }
    val openLine = if (open.isEmpty()) "All clear. No open tasks."
        else open.joinToString("\n") { "• " + it.optString("title", "Untitled task") }
    val body = listOf(pendingLine, openLine).filter { it.isNotBlank() }.joinToString("\n")
    val first = open.firstOrNull()?.optString("id").orEmpty()
    val manager = AppWidgetManager.getInstance(c)
    val ids = manager.getAppWidgetIds(ComponentName(c, TasksWidget::class.java))
    if (ids.isNotEmpty()) renderWidget(c, manager, ids, "ONE · TASKS", body, "Refresh",
        widgetIntent(c, "refresh_tasks"), if (first.isBlank()) "" else "Complete first task",
        if (first.isBlank()) null else widgetIntent(c, "complete_task", first))
}
class TasksWidget : AppWidgetProvider() {
    override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, options: android.os.Bundle) {
        onUpdate(c, m, intArrayOf(id))
    }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
            val snapshot = runCatching { WidgetData.snapshot(c) }.getOrNull()
            val data = snapshot?.first
            val tasks = data?.optJSONArray("tasks") ?: JSONArray()
            val open = (0 until tasks.length()).mapNotNull { tasks.optJSONObject(it) }
                .filter { !it.optBoolean("done") }.sortedBy { it.optString("due", "9999") }.take(3)
            val body = if (data == null) "Sign in to sync your tasks." else (if (snapshot?.second == true) "Offline · last synced\n" else "") + if (open.isEmpty()) "All clear. No open tasks."
                else open.joinToString("\n") { "• " + it.optString("title", "Untitled task") }
            val first = open.firstOrNull()?.optString("id").orEmpty()
            renderWidget(c, m, ids, "ONE · TASKS", body, "Refresh", widgetIntent(c, "refresh_tasks"),
                if (first.isBlank()) "" else "Complete first task", if (first.isBlank()) null else widgetIntent(c, "complete_task", first))
            } finally { pending.finish() }
        }
    }
}
class MoneyWidget : AppWidgetProvider() {
    override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, options: android.os.Bundle) {
        onUpdate(c, m, intArrayOf(id))
    }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
            val snapshot = runCatching { WidgetData.snapshot(c) }.getOrNull()
            val data = snapshot?.first
            val rows = data?.optJSONArray("expenses") ?: JSONArray()
            val month = LocalDate.now().toString().take(7)
            var spent = 0.0; var income = 0.0
            for (i in 0 until rows.length()) {
                val item = rows.optJSONObject(i) ?: continue
                if (!item.optString("date").startsWith(month)) continue
                if (item.optString("kind", "expense") == "income") income += item.optDouble("amount")
                if (item.optString("kind", "expense") == "expense") spent += item.optDouble("amount")
            }
            val body = if (data == null) "Sign in to sync your money." else (if (snapshot?.second == true) "Offline · last synced\n" else "") + "Spent  ₹" + spent.toLong() + "\nIncome  ₹" + income.toLong()
            renderWidget(c, m, ids, "ONE · MONEY", body, "Refresh", widgetIntent(c, "refresh_money"),
                "+ Add expense", PendingIntent.getActivity(c, 201, Intent(c, WidgetEntryActivity::class.java).putExtra("kind", "expense"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            } finally { pending.finish() }
        }
    }
}
class NotesWidget : AppWidgetProvider() {
    override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, options: android.os.Bundle) {
        onUpdate(c, m, intArrayOf(id))
    }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
            val snapshot = runCatching { WidgetData.snapshot(c) }.getOrNull()
            val data = snapshot?.first
            val rows = data?.optJSONArray("notes") ?: JSONArray()
            val latest = if (rows.length() > 0) rows.optJSONObject(rows.length() - 1) else null
            val body = if (data == null) "Sign in to sync your notes." else (if (snapshot?.second == true) "Offline · last synced\n" else "") + (latest?.optString("content")?.take(110) ?: "Your latest note appears here.")
            renderWidget(c, m, ids, "ONE · NOTES", body, "Refresh", widgetIntent(c, "refresh_notes"),
                "+ New note", PendingIntent.getActivity(c, 202, Intent(c, WidgetEntryActivity::class.java).putExtra("kind", "note"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            } finally { pending.finish() }
        }
    }
}
class FocusWidget : AppWidgetProvider() {
    override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, options: android.os.Bundle) {
        onUpdate(c, m, intArrayOf(id))
    }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        val end = c.getSharedPreferences("one_focus_widget", 0).getLong("end", 0L)
        val left = ((end - System.currentTimeMillis()).coerceAtLeast(0) / 1000)
        val body = if (left > 0) "Focus session in progress." else "Ready for a 25-minute focus session."
        renderWidget(c, m, ids, "ONE · FOCUS", body, if (left > 0) "Stop" else "Start 25 min",
            widgetIntent(c, "toggle_focus"), "Reset", widgetIntent(c, "reset_focus"))
        ids.forEach { id ->
            val views = RemoteViews(c.packageName, R.layout.widget_workspace)
            val options = m.getAppWidgetOptions(id)
            val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
            val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
            val compact = width < 180 || height < 120
            views.setTextViewText(R.id.widget_icon, "F")
            views.setTextViewText(R.id.widget_title, "Focus")
            views.setTextViewTextSize(R.id.widget_title, 0, if (compact) 15f else 18f)
            views.setTextViewTextSize(R.id.widget_chronometer, 0, if (compact) 22f else 28f)
            views.setTextViewTextSize(R.id.widget_body, 0, if (compact) 12f else 14f)
            views.setViewVisibility(R.id.widget_body, if (left > 0) android.view.View.GONE else android.view.View.VISIBLE)
            views.setViewVisibility(R.id.widget_chronometer, if (left > 0) android.view.View.VISIBLE else android.view.View.GONE)
            views.setViewVisibility(R.id.widget_secondary, if (compact) android.view.View.GONE else android.view.View.VISIBLE)
            if (left > 0) {
                views.setChronometer(R.id.widget_chronometer, SystemClock.elapsedRealtime() + left * 1000, "%s", true)
                views.setChronometerCountDown(R.id.widget_chronometer, true)
            }
            views.setTextViewText(R.id.widget_action, if (left > 0) "Stop" else "Start 25 min")
            views.setOnClickPendingIntent(R.id.widget_action, widgetIntent(c, "toggle_focus"))
            views.setTextViewText(R.id.widget_secondary, "Reset")
            views.setOnClickPendingIntent(R.id.widget_secondary, widgetIntent(c, "reset_focus"))
            m.updateAppWidget(id, views)
        }
    }
}
class WidgetActionReceiver : android.content.BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                try {
                    when (i.action) {
                        "complete_task" -> WidgetData.toggleTaskOfflineFirst(c, i.getStringExtra("taskId").orEmpty())
                        "toggle_focus" -> {
                            val p = c.getSharedPreferences("one_focus_widget", 0)
                            val end = p.getLong("end", 0L)
                            p.edit().putLong("end", if (end > System.currentTimeMillis()) 0L else System.currentTimeMillis() + 1500000L).apply()
                        }
                        "reset_focus" -> c.getSharedPreferences("one_focus_widget", 0).edit().putLong("end", 0L).apply()
                    }
                    c.getSharedPreferences("one_widget_status", 0).edit().remove("last_error").apply()
                } catch (e: Exception) {
                    c.getSharedPreferences("one_widget_status", 0).edit()
                        .putString("last_error", e.message?.take(90) ?: "Action failed. Tap refresh to retry.").apply()
                }
                if (i.action == "complete_task") {
                    // Draw from encrypted local state immediately; do not wait for network I/O.
                    runCatching { redrawTasksFromEncryptedCache(c) }
                    // Replay pending changes only after the optimistic widget state is visible.
                    runCatching { WidgetData.snapshot(c) }
                    runCatching { redrawTasksFromEncryptedCache(c) }
                } else {
                    val manager = AppWidgetManager.getInstance(c)
                    listOf(TasksWidget::class.java, MoneyWidget::class.java, NotesWidget::class.java, FocusWidget::class.java).forEach { cls ->
                        val ids = manager.getAppWidgetIds(ComponentName(c, cls))
                        if (ids.isNotEmpty()) cls.getDeclaredConstructor().newInstance().onUpdate(c, manager, ids)
                    }
                }
            } finally { pending.finish() }
        }
    }
}
class WidgetEntryActivity : android.app.Activity() {
    override fun onCreate(saved: android.os.Bundle?) {
        super.onCreate(saved)
        val kind = intent.getStringExtra("kind") ?: "note"
        fun themeColor(attribute: Int, fallback: Int): Int {
            val value = TypedValue()
            return if (theme.resolveAttribute(attribute, value, true)) {
                if (value.resourceId != 0) getColorStateList(value.resourceId)?.defaultColor ?: value.data else value.data
            } else fallback
        }
        val foreground = themeColor(android.R.attr.textColorPrimary, -1)
        val hintColor = themeColor(android.R.attr.textColorHint, 0xFF9EABC2.toInt())
        val root = android.widget.LinearLayout(this).apply { orientation = 1; setPadding(32, 24, 32, 24); setBackgroundColor(themeColor(android.R.attr.colorBackground, 0xFF101B2D.toInt())) }
        val heading = android.widget.TextView(this).apply { text = if (kind == "note") "New One note" else "Quick expense"; textSize = 22f; setTextColor(foreground) }
        val first = android.widget.EditText(this).apply { hint = if (kind == "note") "Title (optional)" else "Description"; setTextColor(foreground); setHintTextColor(hintColor) }
        val second = android.widget.EditText(this).apply {
            hint = if (kind == "note") "Write your note…" else "Amount in ₹"; setTextColor(foreground); setHintTextColor(hintColor)
            if (kind == "note") { minLines = 4; gravity = android.view.Gravity.TOP }
            else inputType = android.text.InputType.TYPE_CLASS_NUMBER or android.text.InputType.TYPE_NUMBER_FLAG_DECIMAL
        }
        val status = android.widget.TextView(this).apply { setTextColor(themeColor(android.R.attr.colorError, 0xFFFFB4AB.toInt())) }
        val save = android.widget.Button(this).apply { text = "Save to One" }
        root.addView(heading); root.addView(first); root.addView(second); root.addView(status); root.addView(save); setContentView(root)
        save.setOnClickListener {
            save.isEnabled = false
            CoroutineScope(Dispatchers.IO).launch {
                try {
                    if (kind == "note") {
                        if (second.text.isBlank()) throw IllegalArgumentException("Write something first.")
                        WidgetData.addNote(this@WidgetEntryActivity, first.text.toString(), second.text.toString())
                    } else {
                        val amount = second.text.toString().toDoubleOrNull() ?: 0.0
                        if (amount <= 0) throw IllegalArgumentException("Enter a valid amount.")
                        WidgetData.addExpense(this@WidgetEntryActivity, first.text.toString(), amount)
                    }
                    this@WidgetEntryActivity.sendBroadcast(Intent(this@WidgetEntryActivity, WidgetActionReceiver::class.java)
                        .setAction(if (kind == "note") "refresh_notes" else "refresh_money"))
                    withContext(Dispatchers.Main) { finish() }
                } catch (e: Exception) { withContext(Dispatchers.Main) { status.text = e.message ?: "Could not save."; save.isEnabled = true } }
            }
        }
    }
}
