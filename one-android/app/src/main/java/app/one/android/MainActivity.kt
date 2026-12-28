package app.one.android

import android.app.Activity
import android.database.Cursor
import android.provider.OpenableColumns
import android.webkit.JavascriptInterface
import android.util.Base64
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.*
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

class MainActivity : Activity() {
    companion object { const val EXTRA_QUICK_NOTE = "app.one.android.QUICK_NOTE" }
    private val scope = MainScope()
    private lateinit var status: TextView
    private lateinit var login: Button
    private lateinit var disconnect: Button
    private var workspace: WebView? = null
    private var workspaceFrame: FrameLayout? = null
    private var workspaceLoaded = false
    private var requestedPage = "overview"
    private var pendingSharedText: Pair<String, String>? = null
    private val pendingSharedUris = mutableListOf<Uri>()
    private var sharedFilesDelivered = false

    private fun safeRequestedPage(value: String?): String = when (value) {
        "tasks", "expenses", "notes", "ask", "uploads" -> value
        else -> "overview"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestedPage = safeRequestedPage(intent?.getStringExtra("one.page"))
        captureShareIntent(intent)
        renderLogin()
        if (intent?.data != null) handleAuthCallback(intent.data!!)
        else restoreExistingSession()
        if (intent.getBooleanExtra(EXTRA_QUICK_NOTE, false)) openQuickNote()
    }

    private fun renderLogin() {
        val pad = (24 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
            setBackgroundColor(Color.rgb(16, 27, 45))
        }
        root.addView(TextView(this).apply { text = "✦  One"; textSize = 32f; setTextColor(Color.WHITE) })
        root.addView(TextView(this).apply {
            text = "Your workspace, one tap away."; textSize = 16f; setTextColor(Color.LTGRAY)
            setPadding(0, pad / 3, 0, pad)
        })
        login = Button(this).apply { text = "Continue with Google" }
        status = TextView(this).apply { text = "Sign in securely with the Google account you use for One."; textSize = 14f; setTextColor(Color.LTGRAY) }
        disconnect = Button(this).apply { text = "Disconnect account" }
        root.addView(login)
        root.addView(status.apply { setPadding(0, pad / 2, 0, pad / 2) })
        root.addView(disconnect)
        setContentView(ScrollView(this).apply { addView(root) })
        updateSignedInState()
        login.setOnClickListener {
            login.isEnabled = false
            try {
                OneApi.startGoogleSignIn(this)
                status.text = "Opening Google sign-in…"
            } catch (e: Exception) {
                status.text = e.message ?: "Could not start Google sign-in."
                login.isEnabled = true
            }
        }
        disconnect.setOnClickListener {
            OneApi.clearSession(this)
            workspace?.destroy()
            workspace = null
            workspaceFrame = null
            workspaceLoaded = false
            renderLogin()
            status.text = "Account disconnected. Your local workspace data is unchanged."
        }
    }

    private fun restoreExistingSession() {
        if (!OneApi.hasSession(this)) return
        login.isEnabled = false
        status.text = "Restoring your secure One session…"
        scope.launch {
            try {
                OneApi.restoreSession(this@MainActivity)
            } catch (_: Exception) {
                // Keep the encrypted refresh token. The workspace can retry session refresh.
            }
            if (OneApi.hasSession(this@MainActivity)) showWorkspace()
            else {
                status.text = "Your session expired. Continue with Google to sign in again."
                updateSignedInState()
                login.isEnabled = true
            }
        }
    }

    private fun handleAuthCallback(uri: Uri) {
        login.isEnabled = false
        status.text = "Finishing secure sign-in…"
        scope.launch {
            try {
                OneApi.completeGoogleSignIn(this@MainActivity, uri)
                showWorkspace()
            } catch (e: Exception) {
                status.text = e.message ?: "Google sign-in could not be completed."
                OneApi.clearPendingOAuth(this@MainActivity)
                updateSignedInState()
            } finally {
                if (OneApi.hasSession(this@MainActivity)) showWorkspace()
                else login.isEnabled = true
            }
        }
    }

    private fun showWorkspace() {
        if (isFinishing || isDestroyed) return
        if (workspaceFrame != null) {
            workspaceFrame?.visibility = View.VISIBLE
            syncSessionIntoWorkspace()
            return
        }
        val frame = FrameLayout(this)
        val web = WebView(this)
        workspace = web
        workspaceFrame = frame
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.databaseEnabled = true
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.settings.javaScriptCanOpenWindowsAutomatically = false
        web.addJavascriptInterface(ShareBridge(), "OneShare")
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.scheme == "https" && (uri.host == "onebuddy.cv" || uri.host == "www.onebuddy.cv")) return false
                if (uri.scheme == "one" && uri.host == "auth") {
                    handleAuthCallback(uri)
                    return true
                }
                if (uri.scheme == "https" || uri.scheme == "http") {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    return true
                }
                return true
            }
            override fun onPageFinished(view: WebView, url: String?) {
                workspaceLoaded = true
                syncSessionIntoWorkspace()
                deliverSharedFiles()
                saveSharedTextIfReady()
            }
        }
        frame.addView(web, FrameLayout.LayoutParams(-1, -1))
        val widgetCenter = Button(this).apply {
            text = "▦ Widgets"
            textSize = 13f
            setOnClickListener { startActivity(Intent(this@MainActivity, WidgetCenterActivity::class.java)) }
        }
        frame.addView(widgetCenter, FrameLayout.LayoutParams(-2, -2, Gravity.TOP or Gravity.END).apply {
            val margin = (12 * resources.displayMetrics.density).toInt()
            setMargins(margin, margin, margin, margin)
        })
        val loading = ProgressBar(this).apply { isIndeterminate = true }
        frame.addView(loading, FrameLayout.LayoutParams(-2, -2, Gravity.CENTER))
        web.setBackgroundColor(Color.rgb(244, 244, 241))
        setContentView(frame)
        web.loadUrl("https://onebuddy.cv/?page=" + requestedPage)
        frame.postDelayed({ if (loading.parent != null) frame.removeView(loading) }, 1200)
    }

    private fun syncSessionIntoWorkspace() {
        val web = workspace ?: return
        if (!workspaceLoaded) return
        val payload = OneApi.sessionPayload(this) ?: return
        val json = payload.toString()
        val script = "(function(){try{var s=$json;var c=window.getOneSupabaseClient&&window.getOneSupabaseClient();if(!c)return;c.auth.setSession({access_token:s.access_token,refresh_token:s.refresh_token}).then(function(r){if(r.error){console.error('One session restore failed');}}).catch(function(){console.error('One session restore failed');});}catch(e){console.error('One session bridge unavailable');}})();"
        web.evaluateJavascript(script, null)
    }

    override fun onBackPressed() {
        val web = workspace
        if (web != null && web.canGoBack()) web.goBack()
        else if (web != null) {
            workspaceFrame?.visibility = View.GONE
            renderLogin()
            status.text = "Your One workspace is still connected."
        } else super.onBackPressed()
    }

    private fun updateSignedInState() {
        val connected = OneApi.hasSession(this)
        login.visibility = if (connected) View.GONE else View.VISIBLE
        disconnect.visibility = if (connected) View.VISIBLE else View.GONE
        if (connected) status.text = "Your One account is connected."
    }

    private fun openQuickNote() {
        if (!OneApi.hasSession(this)) {
            status.text = "Sign in with Google first, then add your quick note."
            return
        }
        val form = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(36, 12, 36, 0) }
        val title = EditText(this).apply { hint = "Title (optional)" }
        val body = EditText(this).apply {
            hint = "Write a thought or idea…"; minLines = 4; gravity = Gravity.TOP
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE
        }
        form.addView(title); form.addView(body)
        val dialog = AlertDialog.Builder(this).setTitle("New quick note").setView(form)
            .setNegativeButton("Cancel", null).setPositiveButton("Save", null).create()
        dialog.setOnShowListener {
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val content = body.text.toString().trim()
                if (content.isBlank()) { body.error = "Write something first"; return@setOnClickListener }
                dialog.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled = false
                scope.launch {
                    try {
                        OneApi.addQuickNote(this@MainActivity, title.text.toString().trim(), content)
                        dialog.dismiss()
                    } catch (e: Exception) {
                        Toast.makeText(this@MainActivity, e.message ?: "Could not save the note.", Toast.LENGTH_LONG).show()
                        dialog.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled = true
                    }
                }
            }
        }
        dialog.show()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        if (intent == null) return
        setIntent(intent)
        captureShareIntent(intent)
        if (intent.hasExtra("one.page")) requestedPage = safeRequestedPage(intent.getStringExtra("one.page"))
        intent.data?.let { handleAuthCallback(it) }
        if (OneApi.hasSession(this) && workspace != null) workspace?.loadUrl("https://onebuddy.cv/?page=" + requestedPage)
        if (intent.getBooleanExtra(EXTRA_QUICK_NOTE, false)) openQuickNote()
        saveSharedTextIfReady()
    }

    private fun captureShareIntent(incoming: Intent?) {
        if (incoming == null) return
        when (incoming.action) {
            Intent.ACTION_SEND -> {
                val uri = if (android.os.Build.VERSION.SDK_INT >= 33) incoming.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java) else @Suppress("DEPRECATION") (incoming.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri)
                if (uri != null) { pendingSharedUris.clear(); pendingSharedUris.add(uri); sharedFilesDelivered = false; requestedPage = "uploads" }
                else {
                    val shared = incoming.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.trim().orEmpty()
                    if (shared.isNotBlank()) { pendingSharedText = (incoming.getStringExtra(Intent.EXTRA_SUBJECT).orEmpty() to shared); requestedPage = "notes" }
                }
            }
            Intent.ACTION_SEND_MULTIPLE -> {
                val uris = if (android.os.Build.VERSION.SDK_INT >= 33) incoming.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java) else @Suppress("DEPRECATION") (incoming.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM))
                if (!uris.isNullOrEmpty()) { pendingSharedUris.clear(); pendingSharedUris.addAll(uris.take(10)); sharedFilesDelivered = false; requestedPage = "vault" }
            }
        }
    }

    private fun saveSharedTextIfReady() {
        val shared = pendingSharedText ?: return
        if (!OneApi.hasSession(this)) { status.text = "Shared text is ready. Sign in to save it to One Notes."; return }
        pendingSharedText = null
        scope.launch {
            try {
                OneApi.addQuickNote(this@MainActivity, shared.first, shared.second)
                workspace?.loadUrl("https://onebuddy.cv/?page=notes")
                Toast.makeText(this@MainActivity, "Saved to One Notes", Toast.LENGTH_LONG).show()
            } catch (error: Exception) {
                pendingSharedText = shared
                Toast.makeText(this@MainActivity, error.message ?: "Could not save shared text.", Toast.LENGTH_LONG).show()
            }
        }
    }

    private fun deliverSharedFiles() {
        if (sharedFilesDelivered || pendingSharedUris.isEmpty() || !workspaceLoaded || !OneApi.hasSession(this)) return
        sharedFilesDelivered = true
        val script = "(function(){try{var raw=window.OneShare&&window.OneShare.readSharedFiles();if(!raw)return false;var items=JSON.parse(raw);if(!items.length||items.length!==window.OneShare.sharedFileCount())return false;var input=document.querySelector('#document-upload');if(!input)return false;var dt=new DataTransfer();items.forEach(function(item){var bin=atob(item.data),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);dt.items.add(new File([bytes],item.name,{type:item.type||'application/octet-stream'}));});input.files=dt.files;if(typeof processUploadedDocuments!=='function')return false;processUploadedDocuments(dt.files);return true;}catch(e){console.error('One share import failed');return false;}})();"
        workspace?.evaluateJavascript(script) { result ->
            if (result == "true") { pendingSharedUris.clear(); Toast.makeText(this, "Shared files added to One Uploads", Toast.LENGTH_LONG).show() }
            else { sharedFilesDelivered = false; Toast.makeText(this, "Open Uploads in One to finish importing the shared files.", Toast.LENGTH_LONG).show() }
        }
    }

    inner class ShareBridge {
        @JavascriptInterface fun sharedFileCount(): Int = pendingSharedUris.size
        @JavascriptInterface fun readSharedFiles(): String {
            val result = org.json.JSONArray()
            pendingSharedUris.forEach { uri ->
                try {
                    val mime = contentResolver.getType(uri) ?: "application/octet-stream"
                    val name = contentResolver.query(uri, null, null, null, null)?.use { cursor ->
                        val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                        if (index >= 0 && cursor.moveToFirst()) cursor.getString(index) else null
                    } ?: "shared-file"
                    val bytes = contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return@forEach
                    if (bytes.size > 12 * 1024 * 1024) return@forEach
                    if (mime !in listOf("application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif")) return@forEach
                    result.put(org.json.JSONObject().put("name", name).put("type", mime).put("data", Base64.encodeToString(bytes, Base64.NO_WRAP)))
                } catch (_: Exception) { }
            }
            return result.toString()
        }
    }

    override fun onDestroy() {
        workspace?.stopLoading()
        workspace?.destroy()
        workspace = null
        scope.cancel()
        super.onDestroy()
    }
}
