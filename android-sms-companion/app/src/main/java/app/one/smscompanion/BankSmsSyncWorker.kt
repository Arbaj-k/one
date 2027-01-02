package app.one.smscompanion

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters

class BankSmsSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        return try {
            if (OneApi.token(applicationContext).isNullOrBlank()) Result.failure()
            else if (OneApi.syncPending(applicationContext)) Result.success()
            else Result.retry()
        } catch (_: Exception) {
            android.util.Log.w("OneSmsSync", "Queued transaction sync will retry; message content omitted.")
            Result.retry()
        }
    }
}
