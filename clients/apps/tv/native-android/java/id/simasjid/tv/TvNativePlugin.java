package id.simasjid.tv;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.AbstractWindowedCursor;
import android.database.Cursor;
import android.database.CursorWindow;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.media.AudioManager;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;
import android.os.StatFs;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Plugin native Android TV SiMasjid (selaras pola UjianNativePlugin erapor-cbt):
 * - SQLite Native (WAL + CursorWindow 32 MB di API 28+)
 * - Unduh media offline (MP3 murottal cdn.equran.id & poster bebas CORS)
 * - Kontrol volume & bisu hardware (AudioManager.STREAM_MUSIC)
 * - Keep screen on, auto-start boot preference, dan self-update APK via FileProvider
 */
@CapacitorPlugin(name = "TvNative")
public class TvNativePlugin extends Plugin {

    private static final String MIME_APK = "application/vnd.android.package-archive";
    private static final long CURSOR_WINDOW_BYTES = 32L * 1024L * 1024L;
    private static final long BATAS_CACHE_MEDIA_BYTES = 250L * 1024L * 1024L;
    private static final int PORT_LAN_DEFAULT = 48910;
    private static final String TIPE_NSD = "_simasjid-tv._tcp.";
    private static final long JENDELA_TS_LAN_MS = 30_000L;

    private TvDbHelper dbHelper;
    private volatile boolean lanAktif = false;
    private volatile String lanSecretAktif = null;
    private ServerSocket lanServerSocket;
    private NsdManager nsdManager;
    private NsdManager.RegistrationListener nsdRegistrationListener;
    private final LinkedHashMap<String, Long> nonceTerpakai = new LinkedHashMap<>();

    private synchronized TvDbHelper db() {
        if (dbHelper == null) {
            dbHelper = new TvDbHelper(getContext().getApplicationContext());
        }
        return dbHelper;
    }

    // ——— SQLite Native KV (WAL) ———————————————————————————————————————

    @PluginMethod
    public void sqliteAmbil(PluginCall call) {
        String kunci = call.getString("kunci");
        if (kunci == null || kunci.isEmpty()) {
            call.reject("Kunci wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        try (Cursor c = db().getReadableDatabase().query(
            TvDbHelper.TABLE,
            new String[]{"nilai"},
            "kunci = ?",
            new String[]{kunci},
            null,
            null,
            null
        )) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && c instanceof AbstractWindowedCursor) {
                ((AbstractWindowedCursor) c).setWindow(new CursorWindow("simasjid-kv", CURSOR_WINDOW_BYTES));
            }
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
                TvDbHelper.TABLE,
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
            db().getWritableDatabase().delete(TvDbHelper.TABLE, "kunci = ?", new String[]{kunci});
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
            TvDbHelper.TABLE,
            new String[]{"kunci"},
            "kunci LIKE ?",
            new String[]{awalan + "%"},
            null,
            null,
            "kunci ASC"
        )) {
            while (c.moveToNext()) {
                arr.put(c.getString(0));
            }
            JSObject out = new JSObject();
            out.put("kunci", arr);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Gagal membaca daftar kunci SQLite: " + e.getMessage(), "SQLITE_GAGAL");
        }
    }

    // ——— Media Offline (Murottal MP3 & Poster Bebas CORS) —————————————

    @PluginMethod
    public void unduhMedia(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) {
            call.reject("Alamat media tidak diizinkan.", "ARGUMEN_INVALID");
            return;
        }
        new Thread(() -> {
            try {
                File folder = folderMedia();
                File tujuan = new File(folder, namaBerkasMedia(url));
                if (!tujuan.exists() || tujuan.length() == 0) {
                    unduhKe(url, tujuan);
                    pangkasCacheLru(folder, BATAS_CACHE_MEDIA_BYTES);
                } else {
                    tujuan.setLastModified(System.currentTimeMillis());
                }
                JSObject out = new JSObject();
                out.put("path", tujuan.getAbsolutePath());
                call.resolve(out);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Gagal mengunduh media.", "MEDIA_GAGAL");
            }
        }).start();
    }

    @PluginMethod
    public void hapusMedia(PluginCall call) {
        JSONArray daftar = call.getArray("path", new JSArray());
        try {
            String folder = folderMedia().getCanonicalPath();
            for (int i = 0; i < daftar.length(); i++) {
                File f = new File(daftar.getString(i)).getCanonicalFile();
                if (f.getParent() != null && f.getParent().equals(folder)) {
                    f.delete();
                }
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menghapus media: " + e.getMessage(), "MEDIA_GAGAL");
        }
    }

    @PluginMethod
    public void infoMedia(PluginCall call) {
        try {
            File folder = folderMedia();
            File[] files = folder.listFiles();
            int jumlah = 0;
            long totalBytes = 0;
            if (files != null) {
                for (File f : files) {
                    if (f.isFile()) {
                        jumlah++;
                        totalBytes += f.length();
                    }
                }
            }
            StatFs stat = new StatFs(folder.getAbsolutePath());
            long bebasMb = stat.getAvailableBytes() / (1024L * 1024L);
            JSObject out = new JSObject();
            out.put("jumlahBerkas", jumlah);
            out.put("totalMb", Math.round((totalBytes / (1024.0 * 1024.0)) * 10.0) / 10.0);
            out.put("bebasDiskMb", bebasMb);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("Gagal membaca info media: " + e.getMessage(), "MEDIA_GAGAL");
        }
    }

    // ——— Kontrol Volume & Bisu Hardware (AudioManager) ————————————————

    @PluginMethod
    public void ambilVolume(PluginCall call) {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            call.reject("AudioManager tidak tersedia.", "AUDIO_GAGAL");
            return;
        }
        int maks = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
        int kini = am.getStreamVolume(AudioManager.STREAM_MUSIC);
        boolean bisu = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && am.isStreamMute(AudioManager.STREAM_MUSIC);
        JSObject out = new JSObject();
        out.put("volume", Math.round((kini * 100.0f) / maks));
        out.put("bisu", bisu || kini == 0);
        call.resolve(out);
    }

    @PluginMethod
    public void aturVolume(PluginCall call) {
        Integer persen = call.getInt("volume");
        if (persen == null) {
            call.reject("Parameter volume wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            call.reject("AudioManager tidak tersedia.", "AUDIO_GAGAL");
            return;
        }
        int clamped = Math.max(0, Math.min(100, persen));
        int maks = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
        int indeks = Math.round((clamped / 100.0f) * maks);
        am.setStreamVolume(AudioManager.STREAM_MUSIC, indeks, 0);
        JSObject out = new JSObject();
        out.put("volume", clamped);
        out.put("bisu", clamped == 0);
        call.resolve(out);
    }

    @PluginMethod
    public void aturBisu(PluginCall call) {
        boolean bisu = Boolean.TRUE.equals(call.getBoolean("bisu", true));
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) {
            call.reject("AudioManager tidak tersedia.", "AUDIO_GAGAL");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.adjustStreamVolume(
                AudioManager.STREAM_MUSIC,
                bisu ? AudioManager.ADJUST_MUTE : AudioManager.ADJUST_UNMUTE,
                0
            );
        }
        ambilVolume(call);
    }

    // ——— Keep Screen On, Autostart, Info, Launcher, Self-Update APK ———

    @PluginMethod
    public void aturTetapMenyala(PluginCall call) {
        boolean aktif = Boolean.TRUE.equals(call.getBoolean("aktif", true));
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).setTetapMenyala(aktif);
        }
        call.resolve();
    }

    @PluginMethod
    public void aturAutostart(PluginCall call) {
        boolean aktif = Boolean.TRUE.equals(call.getBoolean("aktif", true));
        SharedPreferences prefs = getContext().getSharedPreferences(BootReceiver.PREF_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(BootReceiver.KEY_AUTOSTART, aktif).apply();
        call.resolve();
    }

    @PluginMethod
    public void ambilAutostart(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(BootReceiver.PREF_NAME, Context.MODE_PRIVATE);
        JSObject out = new JSObject();
        out.put("aktif", prefs.getBoolean(BootReceiver.KEY_AUTOSTART, false));
        call.resolve(out);
    }

    @PluginMethod
    public void infoPerangkat(PluginCall call) {
        JSObject out = new JSObject();
        out.put("model", Build.MANUFACTURER + " " + Build.MODEL);
        out.put("osVersi", "Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")");
        call.resolve(out);
    }

    @PluginMethod
    public void keluarKeLauncher(PluginCall call) {
        Intent home = new Intent(Intent.ACTION_MAIN);
        home.addCategory(Intent.CATEGORY_HOME);
        home.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(home);
        call.resolve();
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
                File apk = new File(dir, "simasjid-tv-update.apk");
                unduhKe(url, apk);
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
                call.reject("Gagal memasang pembaruan APK: " + e.getMessage(), "PEMBARUAN_GAGAL");
            }
        }).start();
    }

    // ——— LAN Direct Fase TV-4 (Server HTTP + NSD/mDNS + HMAC-SHA256) ———

    @PluginMethod
    public synchronized void mulaiLanDirect(PluginCall call) {
        String deviceId = call.getString("deviceId");
        String lanSecret = call.getString("lanSecret");
        String nama = call.getString("nama", "SiMasjid TV");
        if (deviceId == null || deviceId.isEmpty() || lanSecret == null || lanSecret.length() < 16) {
            call.reject("deviceId dan lanSecret wajib diisi.", "ARGUMEN_INVALID");
            return;
        }
        tutupLanDirectInternal();
        try {
            ServerSocket srv;
            try {
                srv = new ServerSocket(PORT_LAN_DEFAULT);
            } catch (Exception busy) {
                srv = new ServerSocket(0);
            }
            final ServerSocket serverAktif = srv;
            int port = serverAktif.getLocalPort();
            lanServerSocket = serverAktif;
            lanSecretAktif = lanSecret;
            lanAktif = true;

            Thread listenerThread = new Thread(() -> {
                while (lanAktif && !serverAktif.isClosed()) {
                    try {
                        Socket client = serverAktif.accept();
                        new Thread(() -> tanganiKoneksiLan(client), "simasjid-lan-req").start();
                    } catch (Exception ignored) {
                        if (!lanAktif) break;
                    }
                }
            }, "simasjid-lan-srv");
            listenerThread.setDaemon(true);
            listenerThread.start();

            daftarLayananNsd(deviceId, nama, port);

            JSObject out = new JSObject();
            out.put("aktif", true);
            out.put("port", port);
            call.resolve(out);
        } catch (Exception e) {
            tutupLanDirectInternal();
            call.reject("Gagal memulai LAN Direct: " + e.getMessage(), "LAN_GAGAL");
        }
    }

    @PluginMethod
    public synchronized void hentikanLanDirect(PluginCall call) {
        tutupLanDirectInternal();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        tutupLanDirectInternal();
        super.handleOnDestroy();
    }

    private synchronized void tutupLanDirectInternal() {
        lanAktif = false;
        lanSecretAktif = null;
        if (nsdManager != null && nsdRegistrationListener != null) {
            try {
                nsdManager.unregisterService(nsdRegistrationListener);
            } catch (Exception ignored) {}
            nsdRegistrationListener = null;
        }
        if (lanServerSocket != null) {
            try {
                lanServerSocket.close();
            } catch (Exception ignored) {}
            lanServerSocket = null;
        }
    }

    private void daftarLayananNsd(String deviceId, String nama, int port) {
        try {
            NsdManager mgr = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
            if (mgr == null) return;
            nsdManager = mgr;
            NsdServiceInfo info = new NsdServiceInfo();
            String pendek = deviceId.replace("-", "");
            if (pendek.length() > 8) pendek = pendek.substring(0, 8);
            info.setServiceName("simasjid-" + pendek);
            info.setServiceType(TIPE_NSD);
            info.setPort(port);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                info.setAttribute("deviceId", deviceId);
                info.setAttribute("nama", nama != null ? nama : "SiMasjid TV");
            }
            nsdRegistrationListener = new NsdManager.RegistrationListener() {
                @Override public void onServiceRegistered(NsdServiceInfo s) {}
                @Override public void onRegistrationFailed(NsdServiceInfo s, int err) {}
                @Override public void onServiceUnregistered(NsdServiceInfo s) {}
                @Override public void onUnregistrationFailed(NsdServiceInfo s, int err) {}
            };
            mgr.registerService(info, NsdManager.PROTOCOL_DNS_SD, nsdRegistrationListener);
        } catch (Exception ignored) {
            // Tetap izinkan koneksi LAN meski mDNS gagal di beberapa STB
        }
    }

    private void tanganiKoneksiLan(Socket client) {
        try (Socket s = client) {
            s.setSoTimeout(4_000);
            BufferedReader reader = new BufferedReader(
                new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8)
            );
            String requestLine = reader.readLine();
            if (requestLine == null || !requestLine.startsWith("POST /perintah")) {
                kirimResponsHttp(s.getOutputStream(), 404, "{\"error\":\"not_found\"}");
                return;
            }
            Map<String, String> headers = new HashMap<>();
            String line;
            while ((line = reader.readLine()) != null && !line.isEmpty()) {
                int idx = line.indexOf(':');
                if (idx > 0) {
                    headers.put(
                        line.substring(0, idx).trim().toLowerCase(Locale.US),
                        line.substring(idx + 1).trim()
                    );
                }
            }
            int contentLength = 0;
            try {
                contentLength = Integer.parseInt(headers.getOrDefault("content-length", "0"));
            } catch (NumberFormatException ignored) {}
            if (contentLength <= 0 || contentLength > 16 * 1024) {
                kirimResponsHttp(s.getOutputStream(), 400, "{\"error\":\"bad_body\"}");
                return;
            }
            char[] buf = new char[contentLength];
            int dibaca = 0;
            while (dibaca < contentLength) {
                int n = reader.read(buf, dibaca, contentLength - dibaca);
                if (n < 0) break;
                dibaca += n;
            }
            String body = new String(buf, 0, dibaca);
            String tsStr = headers.get("x-simasjid-ts");
            String nonce = headers.get("x-simasjid-nonce");
            String sig = headers.get("x-simasjid-sig");
            String secret = lanSecretAktif;

            if (secret == null || tsStr == null || nonce == null || sig == null) {
                kirimResponsHttp(s.getOutputStream(), 401, "{\"error\":\"unauthorized\"}");
                return;
            }
            long ts = Long.parseLong(tsStr);
            long now = System.currentTimeMillis();
            if (Math.abs(now - ts) > JENDELA_TS_LAN_MS) {
                kirimResponsHttp(s.getOutputStream(), 401, "{\"error\":\"timestamp_expired\"}");
                return;
            }
            String harapan = hmacSha256Hex(secret, ts + "." + nonce + "." + body);
            if (!MessageDigest.isEqual(
                harapan.getBytes(StandardCharsets.UTF_8),
                sig.toLowerCase(Locale.US).getBytes(StandardCharsets.UTF_8)
            )) {
                kirimResponsHttp(s.getOutputStream(), 401, "{\"error\":\"bad_signature\"}");
                return;
            }
            if (!catatNonceBaru(nonce, now)) {
                kirimResponsHttp(s.getOutputStream(), 409, "{\"error\":\"replay_nonce\"}");
                return;
            }

            JSONObject json = new JSONObject(body);
            String jenis = json.optString("jenis", "");
            if (jenis.isEmpty()) {
                kirimResponsHttp(s.getOutputStream(), 400, "{\"error\":\"jenis_kosong\"}");
                return;
            }
            JSObject ev = new JSObject();
            ev.put("jenis", jenis);
            JSONObject payload = json.optJSONObject("payload");
            ev.put("payload", payload != null ? JSObject.fromJSONObject(payload) : new JSObject());
            ev.put("dibuatPada", now);
            notifyListeners("perintahLan", ev);

            kirimResponsHttp(s.getOutputStream(), 200, "{\"ok\":true}");
        } catch (Exception e) {
            try {
                kirimResponsHttp(client.getOutputStream(), 500, "{\"error\":\"internal\"}");
            } catch (Exception ignored) {}
        }
    }

    private synchronized boolean catatNonceBaru(String nonce, long nowMs) {
        Iterator<Map.Entry<String, Long>> it = nonceTerpakai.entrySet().iterator();
        while (it.hasNext()) {
            if (it.next().getValue() <= nowMs) it.remove();
        }
        if (nonceTerpakai.containsKey(nonce)) return false;
        if (nonceTerpakai.size() >= 256) {
            Iterator<String> first = nonceTerpakai.keySet().iterator();
            if (first.hasNext()) {
                first.next();
                first.remove();
            }
        }
        nonceTerpakai.put(nonce, nowMs + JENDELA_TS_LAN_MS * 2);
        return true;
    }

    private static void kirimResponsHttp(OutputStream out, int code, String body) throws Exception {
        byte[] bodyBytes = body.getBytes(StandardCharsets.UTF_8);
        String header = "HTTP/1.1 " + code + (code == 200 ? " OK" : " Error") + "\r\n" +
            "Content-Type: application/json\r\n" +
            "Content-Length: " + bodyBytes.length + "\r\n" +
            "Connection: close\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        out.write(bodyBytes);
        out.flush();
    }

    private static String hmacSha256Hex(String secret, String pesan) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] digest = mac.doFinal(pesan.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) sb.append(String.format(Locale.US, "%02x", b));
        return sb.toString();
    }

    private File folderMedia() throws Exception {
        File folder = new File(getContext().getFilesDir(), "media");
        if (!folder.exists() && !folder.mkdirs()) {
            throw new Exception("Tidak bisa membuat folder media.");
        }
        return folder;
    }

    private static void unduhKe(String urlStr, File tujuan) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
        conn.setConnectTimeout(15_000);
        conn.setReadTimeout(45_000);
        conn.setInstanceFollowRedirects(true);
        int status = conn.getResponseCode();
        if (status < 200 || status >= 300) {
            throw new Exception("HTTP " + status + " saat mengunduh media");
        }
        File sementara = new File(tujuan.getParentFile(), tujuan.getName() + ".tmp");
        try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(sementara)) {
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
            }
        } finally {
            conn.disconnect();
        }
        if (!sementara.renameTo(tujuan)) {
            throw new Exception("Gagal memindahkan berkas unduhan.");
        }
    }

    private static void pangkasCacheLru(File folder, long batasBytes) {
        File[] files = folder.listFiles();
        if (files == null) return;
        long total = 0;
        for (File f : files) {
            if (f.isFile()) total += f.length();
        }
        if (total <= batasBytes) return;
        java.util.Arrays.sort(files, (a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        for (File f : files) {
            if (total <= batasBytes) break;
            if (f.isFile()) {
                long len = f.length();
                if (f.delete()) total -= len;
            }
        }
    }

    private static String namaBerkasMedia(String url) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(url.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder();
        for (byte b : digest) hex.append(String.format(Locale.US, "%02x", b));
        String path = new URL(url).getPath();
        int dot = path.lastIndexOf('.');
        String ext = "bin";
        if (dot > 0 && dot < path.length() - 1) {
            String cand = path.substring(dot + 1).toLowerCase(Locale.US).replaceAll("[^a-z0-9]", "");
            if (!cand.isEmpty() && cand.length() <= 5) ext = cand;
        }
        return hex + "." + ext;
    }

    private static final class TvDbHelper extends SQLiteOpenHelper {
        static final String TABLE = "simasjid_kv";

        TvDbHelper(Context ctx) {
            super(ctx, "simasjid_tv.db", null, 1);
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
