package id.simasjid.remote;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Plugin native Android untuk SiMasjid Remote (SQLite WAL + self-update APK).
 */
@CapacitorPlugin(name = "RemoteNative")
public class RemoteNativePlugin extends Plugin {

    private static final String MIME_APK = "application/vnd.android.package-archive";
    private RemoteDbHelper dbHelper;

    private synchronized RemoteDbHelper db() {
        if (dbHelper == null) {
            dbHelper = new RemoteDbHelper(getContext().getApplicationContext());
        }
        return dbHelper;
    }

    @PluginMethod
    public void sqliteAmbil(PluginCall call) {
        String kunci = call.getString("kunci");
        if (kunci == null || kunci.isEmpty()) {
            call.reject("Kunci wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        try (Cursor c = db().getReadableDatabase().query(
            RemoteDbHelper.TABLE,
            new String[]{"nilai"},
            "kunci = ?",
            new String[]{kunci},
            null,
            null,
            null
        )) {
            JSObject out = new JSObject();
            if (c.moveToFirst()) {
                out.put("ada", true);
                out.put("nilai", c.getString(0));
            } else {
                out.put("ada", false);
            }
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Gagal membaca SQLite: " + e.getMessage(), "SQLITE_GAGAL");
        }
    }

    @PluginMethod
    public void sqliteSimpan(PluginCall call) {
        String kunci = call.getString("kunci");
        String nilai = call.getString("nilai");
        if (kunci == null || nilai == null) {
            call.reject("Kunci dan nilai wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        try {
            ContentValues cv = new ContentValues();
            cv.put("kunci", kunci);
            cv.put("nilai", nilai);
            cv.put("diperbarui_pada", System.currentTimeMillis());
            db().getWritableDatabase().insertWithOnConflict(
                RemoteDbHelper.TABLE,
                null,
                cv,
                SQLiteDatabase.CONFLICT_REPLACE
            );
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menulis SQLite: " + e.getMessage(), "SQLITE_GAGAL");
        }
    }

    @PluginMethod
    public void sqliteHapus(PluginCall call) {
        String kunci = call.getString("kunci");
        if (kunci == null) {
            call.reject("Kunci wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        try {
            db().getWritableDatabase().delete(RemoteDbHelper.TABLE, "kunci = ?", new String[]{kunci});
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menghapus SQLite: " + e.getMessage(), "SQLITE_GAGAL");
        }
    }

    @PluginMethod
    public void sqliteDaftarKunci(PluginCall call) {
        String awalan = call.getString("awalan", "");
        JSArray arr = new JSArray();
        try (Cursor c = db().getReadableDatabase().query(
            RemoteDbHelper.TABLE,
            new String[]{"kunci"},
            "kunci LIKE ?",
            new String[]{awalan + "%"},
            null,
            null,
            "kunci ASC"
        )) {
            while (c.moveToNext()) arr.put(c.getString(0));
            JSObject out = new JSObject();
            out.put("kunci", arr);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Gagal membaca daftar kunci SQLite: " + e.getMessage(), "SQLITE_GAGAL");
        }
    }

    @PluginMethod
    public void pasangApk(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("URL APK wajib memakai HTTPS.", "ARGUMEN_INVALID");
            return;
        }
        new Thread(() -> {
            try {
                File dir = new File(getContext().getCacheDir(), "pembaruan");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("Gagal membuat folder pembaruan");
                File apk = new File(dir, "simasjid-remote-update.apk");
                HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(15_000);
                conn.setReadTimeout(45_000);
                conn.setInstanceFollowRedirects(true);
                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[16 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                } finally {
                    conn.disconnect();
                }
                Uri uri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    apk
                );
                Intent pasang = new Intent(Intent.ACTION_VIEW);
                pasang.setDataAndType(uri, MIME_APK);
                pasang.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(pasang);
                call.resolve();
            } catch (Exception e) {
                call.reject("Gagal memasang APK: " + e.getMessage(), "PEMBARUAN_GAGAL");
            }
        }).start();
    }

    private static final class RemoteDbHelper extends SQLiteOpenHelper {
        static final String TABLE = "simasjid_remote_kv";

        RemoteDbHelper(Context ctx) {
            super(ctx, "simasjid_remote.db", null, 1);
        }

        @Override
        public void onConfigure(SQLiteDatabase db) {
            super.onConfigure(db);
            db.enableWriteAheadLogging();
        }

        @Override
        public void onCreate(SQLiteDatabase db) {
            db.execSQL(
                "CREATE TABLE IF NOT EXISTS " + TABLE + " (" +
                "kunci TEXT PRIMARY KEY NOT NULL, " +
                "nilai TEXT NOT NULL, " +
                "diperbarui_pada INTEGER NOT NULL)"
            );
        }

        @Override
        public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {}
    }
}
