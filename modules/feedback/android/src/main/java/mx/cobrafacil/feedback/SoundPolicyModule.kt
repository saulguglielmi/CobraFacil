package mx.cobrafacil.feedback

import android.app.NotificationManager
import android.media.AudioManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SoundPolicyModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SoundPolicy")
    Function("mode") {
      val ctx = appContext.reactContext
      val audio = ctx?.getSystemService(AudioManager::class.java)
      val notifications = ctx?.getSystemService(NotificationManager::class.java)
      if (notifications?.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL)
        AudioManager.RINGER_MODE_SILENT
      else audio?.ringerMode ?: AudioManager.RINGER_MODE_SILENT
    }
  }
}
