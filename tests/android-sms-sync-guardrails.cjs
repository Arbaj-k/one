const fs = require('node:fs');
const assert = require('node:assert/strict');

const root = 'android-sms-companion/app/src/main/java/app/one/smscompanion/';
const api = fs.readFileSync(root + 'OneApi.kt', 'utf8');
const receiver = fs.readFileSync(root + 'BankSmsReceiver.kt', 'utf8');
const worker = fs.readFileSync(root + 'BankSmsSyncWorker.kt', 'utf8');
const activity = fs.readFileSync(root + 'MainActivity.kt', 'utf8');

assert.match(api, /EncryptedSharedPreferences\.create/, 'pending transaction queue must use encrypted preferences');
assert.match(api, /pending_transactions/, 'pending transactions must persist locally');
assert.match(api, /NetworkType\.CONNECTED/, 'sync work must wait for connectivity');
assert.match(api, /ExistingWorkPolicy\.APPEND_OR_REPLACE/, 'sync work must not silently replace queued work');
assert.match(api, /if \(item\.optBoolean\("accepted", false\)\)/, 'only server-accepted transactions may be removed');
assert.match(api, /results\.length\(\) != count/, 'incomplete server responses must preserve the queue');
assert.match(receiver, /messages\.joinToString\(separator = ""\)/, 'multipart SMS segments must be joined before parsing');
assert.match(receiver, /OneApi\.enqueueSync\(context, listOf\(parsed\)\)/, 'receiver must queue instead of doing network work');
const logStatements = receiver.split(/\r?\n/).filter(line => /\bLog\./.test(line)).join('\n');
assert.doesNotMatch(logStatements, /messageBody|\bbody\b|parsed/, 'raw SMS content and parsed transaction data must not be logged');
assert.match(worker, /Result\.retry\(\)/, 'worker must retry failed or remaining transactions');
assert.match(activity, /OneApi\.schedulePendingSync\(this\)/, 'existing sessions must resume pending transactions');
assert.match(activity, /OneApi\.schedulePendingSync\(this@MainActivity\)/, 'new sign-ins must resume pending transactions');

console.log('Android SMS Sync guardrails passed: encrypted offline queue, multipart parsing, accepted-only acknowledgement, automatic retry and sign-in recovery.');
