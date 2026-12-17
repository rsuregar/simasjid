package id.simasjid.remote;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Plugin native Android untuk SiMasjid Remote (SQLite WAL + self-update APK).
 */
@CapacitorPlugin(name = "RemoteNative")
public class RemoteNativePlugin extends Plugin {

    private static final String MIME_APK = "application/vnd.android.package-archive";
    private static final String TIPE_NSD = "_simasjid-tv._tcp.";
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

    // ——— LAN Direct Fase TV-4 (Penemuan mDNS/NSD + Pengiriman HMAC-SHA256) ———

    @PluginMethod
    public void temukanTvLan(PluginCall call) {
        int durasiMs = Math.min(5_000, Math.max(800, call.getInt("durasiMs", 2_200)));
        NsdManager nsdManager = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
        if (nsdManager == null) {
            JSObject out = new JSObject();
            out.put("perangkat", new JSArray());
            call.resolve(out);
            return;
        }
        Map<String, JSObject> ditemukan = new ConcurrentHashMap<>();
        NsdManager.DiscoveryListener listener = new NsdManager.DiscoveryListener() {
            @Override public void onDiscoveryStarted(String regType) {}
            @Override public void onServiceFound(NsdServiceInfo service) {
                if (!service.getServiceType().contains("_simasjid-tv")) return;
                try {
                    nsdManager.resolveService(service, new NsdManager.ResolveListener() {
                        @Override public void onResolveFailed(NsdServiceInfo s, int err) {}
                        @Override public void onServiceResolved(NsdServiceInfo resolved) {
                            InetAddress host = resolved.getHost();
                            if (host == null || !host.isSiteLocalAddress()) return;
                            String deviceId = resolved.getServiceName();
                            String nama = resolved.getServiceName();
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                                Map<String, byte[]> attrs = resolved.getAttributes();
                                if (attrs != null) {
                                    byte[] idBytes = attrs.get("deviceId");
                                    if (idBytes != null && idBytes.length > 0) {
                                        deviceId = new String(idBytes, StandardCharsets.UTF_8);
                                    }
                                    byte[] namaBytes = attrs.get("nama");
                                    if (namaBytes != null && namaBytes.length > 0) {
                                        nama = new String(namaBytes, StandardCharsets.UTF_8);
                                    }
                                }
                            }
                            JSObject item = new JSObject();
                            item.put("deviceId", deviceId);
                            item.put("nama", nama);
                            item.put("host", host.getHostAddress());
                            item.put("port", resolved.getPort());
                            ditemukan.put(deviceId, item);
                        }
                    });
                } catch (Exception ignored) {}
            }
            @Override public void onServiceLost(NsdServiceInfo service) {}
            @Override public void onDiscoveryStopped(String serviceType) {}
            @Override public void onStartDiscoveryFailed(String serviceType, int errorCode) {}
            @Override public void onStopDiscoveryFailed(String serviceType, int errorCode) {}
        };

        new Thread(() -> {
            try {
                nsdManager.discoverServices(TIPE_NSD, NsdManager.PROTOCOL_DNS_SD, listener);
                Thread.sleep(durasiMs);
            } catch (Exception ignored) {
            } finally {
                try {
                    nsdManager.stopServiceDiscovery(listener);
                } catch (Exception ignored) {}
            }
            JSArray arr = new JSArray();
            for (JSObject obj : ditemukan.values()) arr.put(obj);
            JSObject out = new JSObject();
            out.put("perangkat", arr);
            call.resolve(out);
        }, "simasjid-nsd-scan").start();
    }

    @PluginMethod
    public void kirimPerintahLan(PluginCall call) {
        String host = call.getString("host");
        Integer port = call.getInt("port");
        String lanSecret = call.getString("lanSecret");
        String jenis = call.getString("jenis");
        JSObject payload = call.getObject("payload", new JSObject());

        if (host == null || port == null || port <= 0 || port > 65535 || lanSecret == null || lanSecret.length() < 16 || jenis == null) {
            call.reject("Parameter LAN Direct tidak lengkap.", "ARGUMEN_INVALID");
            return;
        }
        new Thread(() -> {
            try {
                InetAddress addr = InetAddress.getByName(host);
                if (!addr.isSiteLocalAddress()) {
                    call.reject("Alamat host bukan jaringan lokal privat (RFC 1918).", "HOST_DILARANG");
                    return;
                }
                long mulai = System.currentTimeMillis();
                long ts = mulai;
                String nonce = UUID.randomUUID().toString();
                JSONObject bodyObj = new JSONObject();
                bodyObj.put("jenis", jenis);
                bodyObj.put("payload", payload != null ? payload : new JSONObject());
                String body = bodyObj.toString();
                String sig = hmacSha256Hex(lanSecret, ts + "." + nonce + "." + body);

                HttpURLConnection conn = (HttpURLConnection) new URL("http://" + addr.getHostAddress() + ":" + port + "/perintah").openConnection();
                conn.setRequestMethod("POST");
                conn.setConnectTimeout(1_500);
                conn.setReadTimeout(2_000);
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setRequestProperty("X-Simasjid-Ts", String.valueOf(ts));
                conn.setRequestProperty("X-Simasjid-Nonce", nonce);
                conn.setRequestProperty("X-Simasjid-Sig", sig);
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                try (OutputStream out = conn.getOutputStream()) {
                    out.write(bytes);
                }
                int code = conn.getResponseCode();
                conn.disconnect();
                if (code < 200 || code >= 300) {
                    call.reject("TV LAN menolak perintah (HTTP " + code + ").", "LAN_DITOLAK");
                    return;
                }
                JSObject res = new JSObject();
                res.put("ok", true);
                res.put("latensiMs", System.currentTimeMillis() - mulai);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("Gagal mengirim perintah LAN: " + e.getMessage(), "LAN_GAGAL");
            }
        }, "simasjid-lan-send").start();
    }

    private static String hmacSha256Hex(String secret, String pesan) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] digest = mac.doFinal(pesan.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) sb.append(String.format(Locale.US, "%02x", b));
        return sb.toString();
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
