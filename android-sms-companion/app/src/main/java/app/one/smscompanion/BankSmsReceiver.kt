package app.one.smscompanion
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony

class BankSmsReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
        val prefs = context.getSharedPreferences("one_sms_settings", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("capture_enabled", false) || OneApi.token(context).isNullOrBlank()) return
        val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
        if (messages.isEmpty()) return
        // Android delivers long SMS alerts as multiple segments; parse the joined body once.
        val body = messages.joinToString(separator = "") { it.messageBody.orEmpty() }
        val sender = messages.firstOrNull()?.originatingAddress.orEmpty()
        val receivedAt = messages.maxOfOrNull { it.timestampMillis } ?: System.currentTimeMillis()
        val parsed = TransactionParser.parse(sender, body, receivedAt) ?: return
        try { OneApi.enqueueSync(context, listOf(parsed)) }
        catch (_: Exception) { android.util.Log.w("OneSmsSync", "Could not queue transaction sync; message content omitted.") }
    }
}
