use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Manager, PhysicalPosition, PhysicalSize, State, WebviewUrl, WebviewWindowBuilder,
    WindowEvent,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_opener::OpenerExt;

const CTL_PORT: u16 = 48921;

struct AppState {
    ctl_token: String,
    dir_data: PathBuf,
    daemon_child: Arc<Mutex<Option<Child>>>,
    sedang_keluar: Arc<Mutex<bool>>,
    /// Teknisi sengaja menutup Layar TV (pintasan/tray/relaunch): jangan dibuka ulang otomatis.
    tv_ditutup_teknisi: AtomicBool,
    /// Hanya satu thread pemulihan Layar TV yang boleh jalan.
    pemulihan_berjalan: AtomicBool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StatusDesktop {
    siap: bool,
    galat: Option<String>,
    port: u16,
    url_lokal: String,
    url_lan: Option<String>,
    qr_remote_svg: Option<String>,
    jumlah_layar: usize,
    tv_terbuka: bool,
    mode_box: bool,
    jalan_saat_login: bool,
    dir_data: String,
    backup_terakhir: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct HasilBackup {
    ok: bool,
    pesan: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct InputOpsi {
    mode_box: Option<bool>,
    jalan_saat_login: Option<bool>,
}

fn buat_token_acak() -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let pid = std::process::id();
    format!("simasjid-{:x}-{:x}", nanos, pid)
}

fn temukan_path_sidecar_node(app: &AppHandle) -> PathBuf {
    let nama_bin = if cfg!(target_os = "windows") {
        "simasjid-node.exe"
    } else {
        "simasjid-node"
    };

    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            let kandidat = parent.join(nama_bin);
            if kandidat.exists() {
                return kandidat;
            }
        }
    }

    if let Ok(res_dir) = app.path().resource_dir() {
        let kandidat = res_dir.join("binaries").join(nama_bin);
        if kandidat.exists() {
            return kandidat;
        }
    }

    PathBuf::from(if cfg!(target_os = "windows") {
        "node.exe"
    } else {
        "node"
    })
}

fn temukan_direktori_runtime(app: &AppHandle) -> (PathBuf, PathBuf) {
    if let Ok(res_dir) = app.path().resource_dir() {
        let daemon_res = res_dir.join("resources").join("daemon").join("dist").join("daemon.js");
        let server_res = res_dir.join("resources").join("app-server");
        if daemon_res.exists() && server_res.exists() {
            return (daemon_res, server_res);
        }
        let daemon_alt = res_dir.join("daemon").join("dist").join("daemon.js");
        let server_alt = res_dir.join("app-server");
        if daemon_alt.exists() && server_alt.exists() {
            return (daemon_alt, server_alt);
        }
    }

    let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let desktop_root = manifest.parent().unwrap_or(&manifest);
    let daemon_dev = desktop_root.join("dist").join("daemon.js");
    let server_dev = desktop_root.join("resources").join("app-server");
    (daemon_dev, server_dev)
}

fn nyalakan_daemon(app: &AppHandle, dir_data: &PathBuf, token: &str) -> Option<Child> {
    let node_bin = temukan_path_sidecar_node(app);
    let (daemon_js, server_dir) = temukan_direktori_runtime(app);

    let mut cmd = Command::new(&node_bin);
    cmd.arg(&daemon_js)
        .env("SIMASJID_DATA_DIR", dir_data)
        .env("SIMASJID_SERVER_DIR", &server_dir)
        .env("SIMASJID_CTL_PORT", CTL_PORT.to_string())
        .env("SIMASJID_CTL_TOKEN", token)
        .stdin(Stdio::null())
        .stdout(Stdio::inherit())
        .stderr(Stdio::inherit());

    match cmd.spawn() {
        Ok(child) => Some(child),
        Err(err) => {
            eprintln!("[tauri] Gagal menyalakan sidecar daemon ({:?}): {}", node_bin, err);
            None
        }
    }
}

fn panggil_daemon_get(token: &str, path: &str) -> Result<Value, String> {
    let url = format!("http://127.0.0.1:{}{}", CTL_PORT, path);
    let resp = ureq::get(&url)
        .set("Authorization", &format!("Bearer {}", token))
        .timeout(Duration::from_secs(4))
        .call()
        .map_err(|e| e.to_string())?;
    resp.into_json::<Value>().map_err(|e| e.to_string())
}

fn panggil_daemon_post(token: &str, path: &str, body: Value) -> Result<Value, String> {
    let url = format!("http://127.0.0.1:{}{}", CTL_PORT, path);
    let resp = ureq::post(&url)
        .set("Authorization", &format!("Bearer {}", token))
        .timeout(Duration::from_secs(30))
        .send_json(body)
        .map_err(|e| e.to_string())?;
    resp.into_json::<Value>().map_err(|e| e.to_string())
}

fn kumpulkan_status(app: &AppHandle, state: &AppState) -> StatusDesktop {
    let jumlah_layar = app
        .available_monitors()
        .map(|m| m.len())
        .unwrap_or(1);
    let tv_terbuka = app.get_webview_window("tv").is_some();
    // Status asli dari OS (bukan sekadar isi config.json).
    let jalan_os = app.autolaunch().is_enabled().ok();

    match panggil_daemon_get(&state.ctl_token, "/status") {
        Ok(v) => StatusDesktop {
            siap: v["siap"].as_bool().unwrap_or(false),
            galat: v["galat"].as_str().map(|s| s.to_string()),
            port: v["port"].as_u64().unwrap_or(3000) as u16,
            url_lokal: v["urlLokal"]
                .as_str()
                .unwrap_or("http://127.0.0.1:3000")
                .to_string(),
            url_lan: v["urlLan"].as_str().map(|s| s.to_string()),
            qr_remote_svg: v["qrRemoteSvg"].as_str().map(|s| s.to_string()),
            jumlah_layar,
            tv_terbuka,
            mode_box: v["modeBox"].as_bool().unwrap_or(false),
            jalan_saat_login: jalan_os.unwrap_or_else(|| v["jalanSaatLogin"].as_bool().unwrap_or(false)),
            dir_data: v["dirData"]
                .as_str()
                .unwrap_or(&state.dir_data.to_string_lossy())
                .to_string(),
            backup_terakhir: v["backupTerakhir"].as_str().map(|s| s.to_string()),
        },
        Err(_) => StatusDesktop {
            siap: false,
            galat: None,
            port: 3000,
            url_lokal: "http://127.0.0.1:3000".to_string(),
            url_lan: None,
            qr_remote_svg: None,
            jumlah_layar,
            tv_terbuka,
            mode_box: false,
            jalan_saat_login: jalan_os.unwrap_or(false),
            dir_data: state.dir_data.to_string_lossy().to_string(),
            backup_terakhir: None,
        },
    }
}

fn buka_jendela_tv_internal(app: &AppHandle, state: &AppState, layar_kedua: bool) -> bool {
    // Jalur pengguna menghapus bendera `tv_ditutup_teknisi` SEBELUM memanggil ini
    // (lihat `buka_tv_oleh_pengguna`); jalur otomatis tidak pernah menghapusnya.
    if sedang_keluar(state) || state.tv_ditutup_teknisi.load(Ordering::SeqCst) {
        return false;
    }
    if let Some(win) = app.get_webview_window("tv") {
        let _ = win.show();
        let _ = win.set_focus();
        return true;
    }

    let status = kumpulkan_status(app, state);
    if !status.siap {
        return false;
    }

    let url_tv = match format!("{}/tv", status.url_lokal).parse() {
        Ok(u) => WebviewUrl::External(u),
        Err(_) => return false,
    };

    // Mode Box: mini-PC khusus TV -> selalu fullscreen tanpa dekorasi. Pakai monitor
    // ke-2 bila ada, kalau hanya 1 monitor pakai monitor utama.
    let fullscreen = layar_kedua || status.mode_box;

    let mut monitors = app.available_monitors().unwrap_or_default();
    // Mode Box: TV mungkin masih negosiasi HDMI; tunggu sebentar bila belum ada monitor.
    if status.mode_box {
        for _ in 0..5 {
            if !monitors.is_empty() {
                break;
            }
            std::thread::sleep(Duration::from_secs(1));
            monitors = app.available_monitors().unwrap_or_default();
        }
    }
    let primary = app.primary_monitor().ok().flatten();
    let target = if fullscreen && monitors.len() > 1 {
        let primary_pos = primary.as_ref().map(|m| *m.position());
        monitors
            .into_iter()
            .find(|m| Some(*m.position()) != primary_pos)
            .or(primary)
    } else {
        primary
    };

    // Tunggu monitor di atas bisa memakan waktu; cek ulang tepat sebelum membuat jendela.
    if sedang_keluar(state) || state.tv_ditutup_teknisi.load(Ordering::SeqCst) {
        return false;
    }
    let mut builder = WebviewWindowBuilder::new(app, "tv", url_tv)
        .title("SiMasjid TV")
        .decorations(!fullscreen)
        .fullscreen(fullscreen);

    if let Some(m) = target {
        let pos: PhysicalPosition<i32> = *m.position();
        let size: PhysicalSize<u32> = *m.size();
        builder = builder
            .position(pos.x as f64, pos.y as f64)
            .inner_size(size.width as f64, size.height as f64);
    }

    match builder.build() {
        Ok(win) => {
            // Layar TV tertutup/crash -> di Mode Box pulihkan otomatis.
            let handle = app.clone();
            win.on_window_event(move |ev| {
                if matches!(ev, WindowEvent::Destroyed) {
                    mulai_pemulihan_tv(&handle);
                }
            });
            true
        }
        Err(_) => false,
    }
}

/// Pembuatan jendela (`build()`) dapat deadlock di Windows bila dipanggil dari command/handler
/// sinkron di main thread, jadi fungsi ini hanya boleh dipanggil dari thread/async command.
fn buka_tv_oleh_pengguna(app: &AppHandle, state: &AppState, layar_kedua: bool) -> bool {
    state.tv_ditutup_teknisi.store(false, Ordering::SeqCst);
    buka_jendela_tv_internal(app, state, layar_kedua)
}

/// Dari handler sinkron (menu tray): buka Layar TV di thread terpisah.
fn buka_tv_di_thread(app: &AppHandle, layar_kedua: bool) {
    let app = app.clone();
    std::thread::spawn(move || {
        let state = app.state::<AppState>();
        buka_tv_oleh_pengguna(&app, &state, layar_kedua);
    });
}

fn tampilkan_dasbor_internal(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

fn opsi_aktif_di_berkas(dir_data: &PathBuf, kunci: &str) -> bool {
    std::fs::read_to_string(dir_data.join("config.json"))
        .ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| v[kunci].as_bool())
        .unwrap_or(false)
}

fn sedang_keluar(state: &AppState) -> bool {
    state.sedang_keluar.lock().map(|g| *g).unwrap_or(false)
}

/// Mode Box: buka Layar TV begitu server siap dan pulihkan bila tertutup. Mencoba terus
/// (jeda 2 dtk, menaik hingga ~10 dtk) sampai TV terbuka, Mode Box dimatikan, teknisi
/// menutup TV, aplikasi keluar, atau daemon melaporkan galat (maka dasbor ditampilkan).
/// Hanya satu thread yang berjalan pada satu waktu.
fn mulai_pemulihan_tv(app: &AppHandle) {
    let Some(state) = app.try_state::<AppState>() else {
        return;
    };
    if sedang_keluar(&state)
        || state.tv_ditutup_teknisi.load(Ordering::SeqCst)
        || !opsi_aktif_di_berkas(&state.dir_data, "modeBox")
        || state.pemulihan_berjalan.swap(true, Ordering::SeqCst)
    {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        let galat = {
            // Guard dilepas (juga saat panic) sebelum pengecekan ulang di bawah.
            let _guard = GuardPemulihan(app.clone());
            jalankan_pemulihan_tv(&app)
        };
        // Cegah `Destroyed` yang terlewat selagi guard masih aktif: cek sekali lagi.
        if !galat && app.get_webview_window("tv").is_none() {
            mulai_pemulihan_tv(&app);
        }
    });
}

/// Mengosongkan `pemulihan_berjalan` saat di-drop, termasuk ketika thread panic.
struct GuardPemulihan(AppHandle);

impl Drop for GuardPemulihan {
    fn drop(&mut self) {
        if let Some(state) = self.0.try_state::<AppState>() {
            state.pemulihan_berjalan.store(false, Ordering::SeqCst);
        }
    }
}

/// Mengembalikan true bila berhenti karena daemon melaporkan galat (dasbor ditampilkan).
fn jalankan_pemulihan_tv(app: &AppHandle) -> bool {
    let state = app.state::<AppState>();
    let mut jeda = Duration::from_secs(2);
    loop {
        std::thread::sleep(jeda);
        jeda = (jeda * 3 / 2).min(Duration::from_secs(10));

        if sedang_keluar(&state)
            || state.tv_ditutup_teknisi.load(Ordering::SeqCst)
            || !opsi_aktif_di_berkas(&state.dir_data, "modeBox")
            || app.get_webview_window("tv").is_some()
        {
            return false;
        }
        if let Ok(v) = panggil_daemon_get(&state.ctl_token, "/status") {
            if v["galat"].as_str().is_some() {
                // Server gagal boot: tampilkan dasbor agar badge galat terlihat.
                tampilkan_dasbor_internal(app);
                return true;
            }
            // Tidak menghapus `tv_ditutup_teknisi`: hanya aksi pengguna yang boleh.
            if v["siap"].as_bool().unwrap_or(false)
                && buka_jendela_tv_internal(app, &state, false)
            {
                return false;
            }
        }
    }
}

fn atur_pintasan_dasbor(app: &AppHandle, aktif: bool) {
    // Ctrl+Shift+D (Cmd+Shift+D di macOS)
    let modifier_utama = if cfg!(target_os = "macos") {
        Modifiers::SUPER
    } else {
        Modifiers::CONTROL
    };
    let pintasan = Shortcut::new(Some(modifier_utama | Modifiers::SHIFT), Code::KeyD);
    let gs = app.global_shortcut();
    let terdaftar = gs.is_registered(pintasan);
    let hasil = if aktif && !terdaftar {
        gs.register(pintasan)
    } else if !aktif && terdaftar {
        gs.unregister(pintasan)
    } else {
        Ok(())
    };
    if let Err(err) = hasil {
        eprintln!("[tauri] Gagal mengatur pintasan dasbor: {}", err);
    }
}

fn tutup_jendela_tv_internal(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("tv") {
        let _ = win.close();
    }
}

/// Teknisi ingin dasbor: tutup Layar TV (tanpa dibuka ulang otomatis) lalu tampilkan dasbor.
fn teknisi_ke_dasbor(app: &AppHandle) {
    tutup_tv_oleh_teknisi(app);
    tampilkan_dasbor_internal(app);
}

/// Teknisi menutup Layar TV (pintasan, tray, tombol, atau buka aplikasi lagi).
fn tutup_tv_oleh_teknisi(app: &AppHandle) {
    if let Some(state) = app.try_state::<AppState>() {
        state.tv_ditutup_teknisi.store(true, Ordering::SeqCst);
    }
    tutup_jendela_tv_internal(app);
}

fn keluar_aman_internal(app: &AppHandle, state: &AppState) {
    if let Ok(mut guard) = state.sedang_keluar.lock() {
        if *guard {
            return;
        }
        *guard = true;
    }
    tutup_jendela_tv_internal(app);
    let _ = panggil_daemon_post(&state.ctl_token, "/shutdown", json!({}));
    std::thread::sleep(Duration::from_millis(400));
    if let Ok(mut guard) = state.daemon_child.lock() {
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
    app.exit(0);
}

#[tauri::command]
fn baca_status(app: AppHandle, state: State<'_, AppState>) -> StatusDesktop {
    kumpulkan_status(&app, &state)
}

#[tauri::command]
fn buka_admin(app: AppHandle, state: State<'_, AppState>) {
    let status = kumpulkan_status(&app, &state);
    let _ = app
        .opener()
        .open_url(format!("{}/admin", status.url_lokal), None::<&str>);
}

#[tauri::command]
async fn buka_tv(
    app: AppHandle,
    state: State<'_, AppState>,
    layar_kedua: bool,
) -> Result<bool, String> {
    // async: pembuatan jendela tidak boleh di main thread (deadlock di Windows).
    Ok(buka_tv_oleh_pengguna(&app, &state, layar_kedua))
}

#[tauri::command]
fn tutup_tv(app: AppHandle) {
    tutup_tv_oleh_teknisi(&app);
}

#[tauri::command]
async fn backup_sekarang(
    app: AppHandle,
    state: State<'_, AppState>,
    pilih_folder: bool,
) -> Result<HasilBackup, String> {
    let tujuan = if pilih_folder {
        match app
            .dialog()
            .file()
            .set_title("Pilih Folder / Flashdisk Tujuan Backup SiMasjid")
            .blocking_pick_folder()
        {
            Some(path) => path.to_string(),
            None => {
                return Ok(HasilBackup {
                    ok: false,
                    pesan: "Backup dibatalkan.".to_string(),
                })
            }
        }
    } else {
        String::new()
    };

    let body = if tujuan.is_empty() {
        json!({})
    } else {
        json!({ "tujuan": tujuan })
    };

    Ok(match panggil_daemon_post(&state.ctl_token, "/backup", body) {
        Ok(v) => HasilBackup {
            ok: v["ok"].as_bool().unwrap_or(false),
            pesan: v["pesan"]
                .as_str()
                .or_else(|| v["error"].as_str())
                .unwrap_or("Backup selesai.")
                .to_string(),
        },
        Err(err) => HasilBackup {
            ok: false,
            pesan: format!("Gagal menghubungi daemon backup: {}", err),
        },
    })
}

#[tauri::command]
fn buka_folder_data(app: AppHandle, state: State<'_, AppState>) {
    let _ = app
        .opener()
        .open_path(state.dir_data.to_string_lossy().to_string(), None::<&str>);
}

#[tauri::command]
async fn atur_opsi(
    app: AppHandle,
    state: State<'_, AppState>,
    opsi: InputOpsi,
) -> Result<StatusDesktop, String> {
    // Atur autostart OS dulu; bila gagal, jangan simpan apa pun.
    if let Some(aktif) = opsi.jalan_saat_login {
        let autostart = app.autolaunch();
        let hasil = if aktif { autostart.enable() } else { autostart.disable() };
        hasil.map_err(|err| format!("Gagal mengatur jalankan saat login: {}", err))?;
    }
    panggil_daemon_post(
        &state.ctl_token,
        "/opsi",
        json!({
            "modeBox": opsi.mode_box,
            "jalanSaatLogin": opsi.jalan_saat_login,
        }),
    )
    .map_err(|err| format!("Gagal menyimpan pengaturan: {}", err))?;

    if let Some(aktif) = opsi.mode_box {
        atur_pintasan_dasbor(&app, aktif);
    }
    Ok(kumpulkan_status(&app, &state))
}

#[tauri::command]
fn keluar_aman(app: AppHandle, state: State<'_, AppState>) {
    keluar_aman_internal(&app, &state);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Wajib didaftarkan PERTAMA. Membuka aplikasi lagi = jalan keluar teknisi ke dasbor
        // tanpa keyboard-shortcut, dan mencegah daemon ganda (bentrok port/token).
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            teknisi_ke_dasbor(app);
        }))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    // Jalan pintas teknisi: keluar dari TV layar penuh, tampilkan dasbor.
                    if event.state() == ShortcutState::Pressed {
                        teknisi_ke_dasbor(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            let dir_data = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| PathBuf::from(".simasjid-data"))
                .join("simasjid-data");
            let _ = std::fs::create_dir_all(&dir_data);
            let mode_box = opsi_aktif_di_berkas(&dir_data, "modeBox");
            let jalan_saat_login = opsi_aktif_di_berkas(&dir_data, "jalanSaatLogin");

            let token = buat_token_acak();
            let child = nyalakan_daemon(app.handle(), &dir_data, &token);

            app.manage(AppState {
                ctl_token: token,
                dir_data,
                daemon_child: Arc::new(Mutex::new(child)),
                sedang_keluar: Arc::new(Mutex::new(false)),
                tv_ditutup_teknisi: AtomicBool::new(false),
                pemulihan_berjalan: AtomicBool::new(false),
            });

            // System Tray menu
            let item_dasbor = MenuItemBuilder::with_id("dasbor", "Tampilkan Dasbor").build(app)?;
            let item_admin =
                MenuItemBuilder::with_id("admin", "Buka Panel Admin (Browser)").build(app)?;
            let item_tv = MenuItemBuilder::with_id("tv", "Buka Layar TV").build(app)?;
            let item_tv2 =
                MenuItemBuilder::with_id("tv2", "Buka Layar TV Monitor 2 (HDMI)").build(app)?;
            let item_tutup_tv =
                MenuItemBuilder::with_id("tutup_tv", "Tutup Layar TV").build(app)?;
            let item_keluar =
                MenuItemBuilder::with_id("keluar", "Keluar Aman (Tutup DB)").build(app)?;

            let menu = MenuBuilder::new(app)
                .item(&item_dasbor)
                .separator()
                .item(&item_admin)
                .item(&item_tv)
                .item(&item_tv2)
                .item(&item_tutup_tv)
                .separator()
                .item(&item_keluar)
                .build()?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("SiMasjid Desktop (Server Lokal)")
                .on_menu_event(|app, event| {
                    let state = app.state::<AppState>();
                    match event.id().as_ref() {
                        "dasbor" => teknisi_ke_dasbor(app),
                        "admin" => {
                            let s = kumpulkan_status(app, &state);
                            let _ = app
                                .opener()
                                .open_url(format!("{}/admin", s.url_lokal), None::<&str>);
                        }
                        "tv" => {
                            buka_tv_di_thread(app, false);
                        }
                        "tv2" => {
                            buka_tv_di_thread(app, true);
                        }
                        "tutup_tv" => tutup_tv_oleh_teknisi(app),
                        "keluar" => keluar_aman_internal(app, &state),
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        teknisi_ke_dasbor(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;

            // Segarkan entri autostart agar path executable-nya selalu terkini.
            if jalan_saat_login {
                if let Err(err) = app.autolaunch().enable() {
                    eprintln!("[tauri] Gagal menyegarkan autostart: {}", err);
                }
            }

            // Jendela utama awalnya tersembunyi (tauri.conf.json) agar tidak berkedip di Mode Box.
            if mode_box {
                atur_pintasan_dasbor(app.handle(), true);
                mulai_pemulihan_tv(app.handle());
            } else {
                tampilkan_dasbor_internal(app.handle());
            }

            // Tutup jendela utama = sembunyikan ke tray agar server masjid tetap hidup 24/7
            if let Some(main_win) = app.get_webview_window("main") {
                let handle = app.handle().clone();
                main_win.on_window_event(move |ev| {
                    if let WindowEvent::CloseRequested { api, .. } = ev {
                        let state = handle.state::<AppState>();
                        if !sedang_keluar(&state) {
                            api.prevent_close();
                            if let Some(w) = handle.get_webview_window("main") {
                                let _ = w.hide();
                            }
                            // Teknisi selesai dengan dasbor: di Mode Box kembalikan Layar TV.
                            state.tv_ditutup_teknisi.store(false, Ordering::SeqCst);
                            mulai_pemulihan_tv(&handle);
                        }
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            baca_status,
            buka_admin,
            buka_tv,
            tutup_tv,
            backup_sekarang,
            buka_folder_data,
            atur_opsi,
            keluar_aman,
        ])
        .run(tauri::generate_context!())
        .expect("Gagal menjalankan SiMasjid Desktop (Tauri)");
}
