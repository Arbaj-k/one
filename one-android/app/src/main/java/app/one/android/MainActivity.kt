package app.one.android

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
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

    private fun themeColor(attribute: Int, fallback: Int): Int {
        val value = TypedValue()
        return if (theme.resolveAttribute(attribute, value, true)) {
            if (value.resourceId != 0) getColorStateList(value.resourceId)?.defaultColor ?: value.data else value.data
        } else fallback
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        render()
        if (intent?.data != null) handleAuthCallback(intent.data!!)
        else restoreExistingSession()
        if (intent.getBooleanExtra(EXTRA_QUICK_NOTE, false)) openQuickNote()
    }

    private fun render() {
        val pad = (24 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
            setBackgroundColor(themeColor(android.R.attr.colorBackground, 0xFF101B2D.toInt()))
        }
        fun text(value: String, size: Float, color: Int = themeColor(android.R.attr.textColorPrimary, 0xFFEAF0FF.toInt())) =
            TextView(this).apply { text = value; textSize = size; setTextColor(color) }
        root.addView(text("✦  One", 32f))
        root.addView(text("Your workspace, one tap away.", 16f).apply { setPadding(0, pad / 3, 0, pad) })
        login = Button(this).apply { text = "Continue with Google" }
        status = text("Sign in securely with the Google account you use for One.", 14f, themeColor(android.R.attr.textColorSecondary, 0xFFB8C5DA.toInt()))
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
            status.text = "Account disconnected. Your One workspace data is unchanged."
            updateSignedInState()
        }
    }

    private fun restoreExistingSession() {
        if (!OneApi.hasSession(this)) return
        login.isEnabled = false
        status.text = "Restoring your secure One session…"
        scope.launch {
            val valid = try { OneApi.restoreSession(this@MainActivity) } catch (_: Exception) {
                status.text = "Could not verify your session. Check your internet connection and retry."
                updateSignedInState()
                login.isEnabled = true
                return@launch
            }
            if (valid) {
                status.text = "Connected to One. Your account is ready."
                updateSignedInState()
            } else {
                OneApi.clearSession(this@MainActivity)
                status.text = "Your session expired. Continue with Google to sign in again."
                updateSignedInState()
            }
            login.isEnabled = !valid
        }
    }

    private fun handleAuthCallback(uri: Uri) {
        login.isEnabled = false
        scope.launch {
            try {
                OneApi.completeGoogleSignIn(this@MainActivity, uri)
                status.text = "Connected securely to your One account."
                updateSignedInState()
            } catch (e: Exception) {
                status.text = e.message ?: "Google sign-in could not be completed."
                OneApi.clearPendingOAuth(this@MainActivity)
                updateSignedInState()
            } finally { login.isEnabled = !OneApi.hasSession(this@MainActivity) }
        }
    }

    private fun updateSignedInState() {
        val connected = OneApi.hasSession(this)
        login.visibility = if (connected) android.view.View.GONE else android.view.View.VISIBLE
        disconnect.visibility = if (connected) android.view.View.VISIBLE else android.view.View.GONE
        if (connected) status.text = "Connected to One. Add One widgets from your Android home-screen widget picker."
    }

    private fun openQuickNote() {
        if (!OneApi.hasSession(this)) {
            status.text = "Sign in with Google first, then add your quick note."
            return
        }
        val form = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(36, 12, 36, 0) }
        val title = EditText(this).apply { hint = "Title (optional)" }
        val body = EditText(this).apply {
            hint = "Write a thought or idea…"
            minLines = 4
            gravity = Gravity.TOP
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
                        status.text = "Quick note saved to your One workspace."
                        dialog.dismiss()
                    } catch (e: Exception) {
                        status.text = e.message ?: "Could not save the note."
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
        intent.data?.let { handleAuthCallback(it) }
        if (intent.getBooleanExtra(EXTRA_QUICK_NOTE, false)) openQuickNote()
    }

    override fun onDestroy() { scope.cancel(); super.onDestroy() }
}
