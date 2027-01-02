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
        val parsed = Telephony.Sms.Intents.getMessagesFromIntent(intent).mapNotNull { sms ->
            TransactionParser.parse(sms.originatingAddress.orEmpty(), sms.messageBody.orEmpty(), sms.timestampMillis)
        }
        if (parsed.isEmpty()) return
        try { OneApi.enqueueSync(context, parsed) }
        catch (_: Exception) { android.util.Log.w("OneSmsSync", "Could not queue transaction sync; message content omitted.") }
    }
}
