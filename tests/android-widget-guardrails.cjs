const fs = require('node:fs');
const assert = require('node:assert/strict');

const root = 'one-android/app/src/main';
const manifest = fs.readFileSync(root + '/AndroidManifest.xml', 'utf8');
const widgets = fs.readFileSync(root + '/java/app/one/android/WorkspaceWidgets.kt', 'utf8');
const layout = fs.readFileSync(root + '/res/layout/widget_workspace.xml', 'utf8');
const api = fs.readFileSync(root + '/java/app/one/android/OneApi.kt', 'utf8');

for (const name of ['TasksWidget', 'MoneyWidget', 'NotesWidget', 'FocusWidget']) {
  assert.ok(manifest.includes('android:name=".' + name + '"'), name + ' must be registered as a launcher widget');
  assert.ok(widgets.includes('class ' + name + ' : AppWidgetProvider()'), name + ' provider is missing');
  const xml = fs.readFileSync(root + '/res/xml/' + name.replace('Widget', '').toLowerCase() + '_widget_info.xml', 'utf8');
  assert.ok(xml.includes('android:widgetCategory="home_screen"'), name + ' must be a home-screen widget');
  assert.ok(xml.includes('android:resizeMode="horizontal|vertical"'), name + ' must support independent launcher resizing');
  assert.ok(xml.includes('android:minResizeWidth=') && xml.includes('android:minResizeHeight='), name + ' needs usable resize bounds');
}
assert.ok(manifest.includes('android:name=".WidgetActionReceiver"'), 'Widget actions must use the internal receiver');
assert.ok(manifest.includes('android:name=".WidgetCenterActivity"'), 'Widget Center must be registered');
assert.ok(manifest.includes('android:name=".WidgetPinReceiver"'), 'Pinned-widget callback receiver must be registered');
const center = fs.readFileSync(root + '/java/app/one/android/WidgetCenterActivity.kt', 'utf8');
assert.ok(center.includes('requestPinAppWidget'), 'Widget Center must request launcher pinning through Android');
for (const name of ['TasksWidget', 'MoneyWidget', 'NotesWidget', 'FocusWidget', 'QuickNoteWidget']) {
  assert.ok(center.includes(name + '::class.java'), name + ' must be selectable in Widget Center');
}
assert.ok(widgets.includes('PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE'), 'Widget PendingIntents must be immutable');
assert.ok(widgets.includes('goAsync()'), 'Network-backed widget updates must finish asynchronously');
assert.ok(widgets.includes('EncryptedSharedPreferences'), 'Widget cache and session must use encrypted preferences');
assert.ok(widgets.includes('widget_last_snapshot'), 'Widgets must retain a last-known workspace snapshot');
assert.ok(widgets.includes('toggleTaskOfflineFirst'), 'Task completion must update optimistically offline-first');
assert.ok(widgets.includes('private fun completeTaskForWidget('), 'Widget task completion must use the same recurring-task lifecycle as the web app');
assert.ok(widgets.includes('"type", "task_complete"'), 'Offline recurring task completion must queue its complete state transition');
assert.ok(widgets.includes('"lastCompletedOccurrence"') && widgets.includes('"completionCount"'), 'Widget recurrence must preserve completion history');
assert.ok(widgets.includes('"daily" -> due.plusDays(1)') && widgets.includes('"weekly" -> due.plusWeeks(1)'), 'Widget recurrence must advance daily and weekly dates');
assert.ok(widgets.includes('"monthly" -> java.time.YearMonth.from(due).plusMonths(1)'), 'Widget monthly recurrence must preserve its anchor day');
assert.ok(widgets.includes('"task_complete" ->'), 'Pending recurring task completion must replay after reconnect');
assert.ok(widgets.includes('op.optString("type") == "task_toggle" || op.optString("type") == "task_complete"'), 'A task completion queued during another sync must remain visible in the encrypted cache');
assert.ok(widgets.includes('widget_pending_ops'), 'Offline widget actions must be queued for replay');
assert.ok(widgets.includes('"note_add"') && widgets.includes('"expense_add"'), 'Queued note and expense mutations must be replayable');
assert.ok(widgets.includes('private suspend fun saveLocalFirst('), 'Android notes and expenses must save to encrypted local storage before network sync');
assert.ok(widgets.includes('"type", "note_add"') && widgets.includes('"type", "expense_add"'), 'Notes and expenses must be queued with replayable operation types');
assert.ok(api.includes('WidgetData.addNote(context, title, content)'), 'Quick Capture must use the offline-first encrypted note queue');
assert.ok(widgets.includes('setChronometerCountDown(R.id.widget_chronometer, true)'), 'Focus widget must use a native countdown chronometer');
assert.ok(widgets.includes('onAppWidgetOptionsChanged'), 'Widget layouts must respond when the launcher resizes them');
assert.ok(layout.includes('@+id/widget_action') && layout.includes('@+id/widget_secondary'), 'Widget actions must have visible controls');
assert.ok(widgets.includes('setAction(if (kind == "note") "refresh_notes" else "refresh_money")'), 'Saving a quick note or expense must immediately refresh launcher widgets');
assert.ok(api.includes('EncryptedSharedPreferences'), 'Android auth session must remain encrypted');
assert.ok(!manifest.match(/READ_SMS|RECEIVE_SMS|SEND_SMS/), 'Standalone One app must not request SMS permissions');
assert.ok(manifest.includes('android.app.shortcuts') && manifest.includes('@xml/shortcuts'), 'Android launcher shortcuts must be registered');
const shortcuts = fs.readFileSync(root + '/res/xml/shortcuts.xml', 'utf8');
for (const [id, page] of [['one_tasks', 'tasks'], ['one_money', 'expenses'], ['one_notes', 'notes'], ['one_ask', 'ask']]) {
  assert.ok(shortcuts.includes('android:shortcutId="' + id + '"'), id + ' launcher shortcut is missing');
  assert.ok(shortcuts.includes('android:value="' + page + '"'), id + ' must deep-link to its One section');
}
const activity = fs.readFileSync(root + '/java/app/one/android/MainActivity.kt', 'utf8');
assert.ok(activity.includes('safeRequestedPage') && activity.includes('"https://onebuddy.cv/?page=" + requestedPage'), 'Android app must open the requested workspace section');
assert.ok(manifest.includes('android.intent.action.SEND') && manifest.includes('android:mimeType="text/plain"'), 'One must appear in Android text sharing targets');
assert.ok(manifest.includes('android:mimeType="image/*"') && manifest.includes('android:mimeType="application/pdf"'), 'One must appear for image and PDF sharing');
assert.ok(manifest.includes('android.intent.action.SEND_MULTIPLE'), 'One must accept multiple shared files');
assert.ok(activity.includes('captureShareIntent') && activity.includes('pendingSharedText'), 'Shared text must be captured and routed to Notes');
assert.ok(activity.includes('OneApi.addQuickNote(this@MainActivity, shared.first, shared.second)'), 'Shared text must be saved as a One note');
assert.ok(activity.includes('OneShare') && activity.includes('readSharedFiles'), 'Shared file bytes must be passed into the existing upload flow');
assert.ok(activity.includes("document.querySelector('#document-upload')") && activity.includes("new File([bytes],item.name"), 'Shared files must enter the existing document upload pipeline');


console.log('Android widget guardrails passed: four standalone resizable widgets, encrypted cache, offline task actions, focus timer and quick-capture refresh.');
