package app.one.android

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class QuickNoteWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { id ->
            val intent = Intent(context, MainActivity::class.java).putExtra(MainActivity.EXTRA_QUICK_NOTE, true)
            val pending = PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val views = RemoteViews(context.packageName, R.layout.widget_quick_note).apply {
                setOnClickPendingIntent(android.R.id.content, pending)
                setOnClickPendingIntent(R.id.widget_quick_note_action, pending)
            }
            manager.updateAppWidget(id, views)
        }
    }
}
