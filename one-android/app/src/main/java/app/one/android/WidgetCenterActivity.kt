package app.one.android

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

class WidgetCenterActivity : Activity() {
    private data class WidgetChoice(val title: String, val detail: String, val provider: Class<*>, val size: String)
    private val choices by lazy {
        listOf(
            WidgetChoice("One Tasks", "See upcoming tasks and complete the first task from your home screen.", TasksWidget::class.java, "Resizable · compact or large"),
            WidgetChoice("One Money", "Check this month's spending and income; add an expense quickly.", MoneyWidget::class.java, "Resizable · compact or large"),
            WidgetChoice("One Notes", "Keep your latest note visible and create a new note in one tap.", NotesWidget::class.java, "Resizable · compact or large"),
            WidgetChoice("One Focus", "Start or stop a 25-minute focus session without opening One.", FocusWidget::class.java, "Resizable · compact or large"),
            WidgetChoice("One Quick Note", "Capture a thought directly from the Android home screen.", QuickNoteWidget::class.java, "Resizable · compact or large")
        )
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pad = (20 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad, pad, pad); setBackgroundColor(Color.rgb(244, 246, 249)) }
        root.addView(TextView(this).apply { text = "Widget Center"; textSize = 28f; setTextColor(Color.rgb(20, 31, 48)); setPadding(0, 0, 0, pad / 2) })
        root.addView(TextView(this).apply {
            text = "Choose what you want on your Android home screen. Tap Add, then confirm the system prompt. You can move or resize widgets from your launcher."
            textSize = 14f; setTextColor(Color.rgb(75, 86, 104)); setPadding(0, 0, 0, pad)
        })
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        choices.forEach { choice ->
            val card = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad, pad, pad); setBackgroundColor(Color.WHITE); elevation = 2f }
            card.addView(TextView(this).apply { text = choice.title; textSize = 19f; setTextColor(Color.rgb(25, 39, 58)) })
            card.addView(TextView(this).apply { text = choice.detail + "\n" + choice.size; textSize = 13f; setTextColor(Color.rgb(83, 96, 115)); setPadding(0, pad / 3, 0, pad / 2) })
            card.addView(Button(this).apply { text = "Add to home screen"; setOnClickListener { requestAdd(choice) } })
            list.addView(card, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = pad })
        }
        root.addView(list)
        root.addView(Button(this).apply {
            text = "Refresh all widgets"
            setOnClickListener {
                sendBroadcast(Intent(this@WidgetCenterActivity, WidgetActionReceiver::class.java).setAction("refresh_widgets"))
                Toast.makeText(this@WidgetCenterActivity, "Widget refresh requested", Toast.LENGTH_SHORT).show()
            }
        })
        setContentView(ScrollView(this).apply { addView(root) })
    }
    private fun requestAdd(choice: WidgetChoice) {
        val manager = AppWidgetManager.getInstance(this)
        if (!manager.isRequestPinAppWidgetSupported) {
            Toast.makeText(this, "Long-press your home screen, open Widgets, then find " + choice.title + ".", Toast.LENGTH_LONG).show()
            return
        }
        val callback = PendingIntent.getBroadcast(this, choice.title.hashCode(),
            Intent(this, WidgetPinReceiver::class.java).putExtra("widget_name", choice.title),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        if (!manager.requestPinAppWidget(ComponentName(this, choice.provider), null, callback)) {
            Toast.makeText(this, "Open your launcher Widgets list and add " + choice.title + ".", Toast.LENGTH_LONG).show()
        }
    }
}
class WidgetPinReceiver : android.content.BroadcastReceiver() {
    override fun onReceive(context: android.content.Context, intent: Intent) {
        Toast.makeText(context, (intent.getStringExtra("widget_name") ?: "One widget") + " added to your home screen.", Toast.LENGTH_SHORT).show()
    }
}
