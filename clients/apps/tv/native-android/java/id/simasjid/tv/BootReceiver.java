package id.simasjid.tv;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/**
 * Membuka SiMasjid TV secara otomatis setelah listrik menyala (BOOT_COMPLETED)
 * atau setelah APK selesai diperbarui (MY_PACKAGE_REPLACED) bila opsi autostart aktif.
 */
public class BootReceiver extends BroadcastReceiver {

    public static final String PREF_NAME = "simasjid_tv_prefs";
    public static final String KEY_AUTOSTART = "autostart_aktif";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        if (
            !Intent.ACTION_BOOT_COMPLETED.equals(action) &&
            !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
        ) {
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_AUTOSTART, false)) {
            return;
        }

        Intent launch = new Intent(context, MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        try {
            context.startActivity(launch);
        } catch (Exception ignored) {
            // Android 10+ membutuhkan izin Display Over Other Apps bila diluncurkan dari background.
        }
    }
}
