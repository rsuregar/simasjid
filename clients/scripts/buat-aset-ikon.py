#!/usr/bin/env python3
"""
Generator aset ikon, adaptive icon, TV Leanback banner, splash screen Android,
dan ikon PWA untuk SiMasjid (Next.js Web/PWA, APK Android TV, APK/PWA Remote).

Memakai supersampling 4× dengan Image.LANCZOS, layered polygon bebas artifak
sudut, warna solid ter-blend presisi, serta font resmi Plus Jakarta Sans.
"""

from __future__ import annotations

import glob
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]

# Palet resmi Pualam & Zaitun (SiMasjid)
BG_DARK = (14, 35, 26, 255)          # #0E231A
BG_MID = (21, 53, 39, 255)           # #153527
EMERALD = (24, 92, 62, 255)          # #185C3E
EMERALD_DEEP = (15, 52, 36, 255)     # #0F3424 (isian kubah di atas emerald)
EMERALD_SOFT = (28, 76, 54, 255)     # #1C4C36
BRASS = (201, 155, 69, 255)          # #C99B45
BRASS_LIGHT = (232, 196, 118, 255)   # #E8C476
BRASS_HAIR = (120, 112, 66, 255)     # hairline dalam di atas emerald
BRASS_FRAME = (102, 89, 50, 255)     # bingkai luar halus di atas bg gelap
IVORY = (244, 241, 232, 255)         # #F4F1E8


def cari_font(bobot: int, ukuran: int) -> ImageFont.FreeTypeFont:
    pola = (
        "node_modules/.pnpm/@fontsource+plus-jakarta-sans*/node_modules/"
        f"@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-{bobot}-normal.woff"
    )
    hasil = glob.glob(str(ROOT / pola))
    if hasil:
        return ImageFont.truetype(hasil[0], ukuran)
    for cadangan in (
        "/System/Library/Fonts/Supplemental/PTSans.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
    ):
        if Path(cadangan).exists():
            return ImageFont.truetype(cadangan, ukuran)
    return ImageFont.load_default()


def buat_radial_bg(lebar: int, tinggi: int) -> Image.Image:
    """Latar gradien radial zamrud gelap yang halus tanpa banding."""
    skala_kecil = 4
    kw = max(64, lebar // skala_kecil)
    kh = max(64, tinggi // skala_kecil)
    img = Image.new("RGBA", (kw, kh), BG_DARK)
    px = img.load()
    cx, cy = kw / 2.0, kh * 0.42
    max_r = math.hypot(kw * 0.62, kh * 0.62)
    for y in range(kh):
        dy = y - cy
        for x in range(kw):
            r = math.hypot(x - cx, dy) / max_r
            t = max(0.0, min(1.0, r))
            t = t * t * (3.0 - 2.0 * t)
            r_c = int(BG_MID[0] * (1.0 - t) + BG_DARK[0] * t)
            g_c = int(BG_MID[1] * (1.0 - t) + BG_DARK[1] * t)
            b_c = int(BG_MID[2] * (1.0 - t) + BG_DARK[2] * t)
            px[x, y] = (r_c, g_c, b_c, 255)
    return img.resize((lebar, tinggi), Image.Resampling.BICUBIC)


def titik_oktagon(cx: float, cy: float, r: float) -> list[tuple[float, float]]:
    """Oktagon beraturan dengan sisi datar di atas/bawah/kiri/kanan."""
    k = r * math.tan(math.pi / 8.0)
    return [
        (cx - k, cy - r),
        (cx + k, cy - r),
        (cx + r, cy - k),
        (cx + r, cy + k),
        (cx + k, cy + r),
        (cx - k, cy + r),
        (cx - r, cy + k),
        (cx - r, cy - k),
    ]


def titik_kubah(cx: float, cy: float, w: float, h: float) -> list[tuple[float, float]]:
    """Poligon kubah masjid halus (sisi bawah rata)."""
    pts: list[tuple[float, float]] = []
    half_w = w / 2.0
    top_y = cy - h * 0.56
    shoulder_y = cy + h * 0.06
    base_y = cy + h * 0.44

    p0 = (cx - half_w, shoulder_y)
    p1 = (cx - half_w * 0.96, top_y + h * 0.28)
    p2 = (cx, top_y)
    steps = 36
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        pts.append((x, y))

    q0 = (cx, top_y)
    q1 = (cx + half_w * 0.96, top_y + h * 0.28)
    q2 = (cx + half_w, shoulder_y)
    for i in range(1, steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * q0[0] + 2 * (1 - t) * t * q1[0] + t ** 2 * q2[0]
        y = (1 - t) ** 2 * q0[1] + 2 * (1 - t) * t * q1[1] + t ** 2 * q2[1]
        pts.append((x, y))

    pts.append((cx + half_w, base_y))
    pts.append((cx - half_w, base_y))
    return pts


def titik_mihrab(cx: float, top_cy: float, base_y: float, r: float) -> list[tuple[float, float]]:
    """Poligon lengkung mihrab mulus (setengah lingkaran + kaki tegak)."""
    pts: list[tuple[float, float]] = []
    steps = 32
    for i in range(steps + 1):
        ang = math.pi + (math.pi * i / steps)
        pts.append((cx + math.cos(ang) * r, top_cy + math.sin(ang) * r))
    pts.append((cx + r, base_y))
    pts.append((cx - r, base_y))
    return pts


def gambar_emblem_masjid(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    size: float,
    varian: str = "tv",
) -> None:
    """Gambar oktagon berlapis (tanpa stroke-join bug) untuk TV/Web/Remote."""
    r_luar = size * 0.465
    tebal_bingkai = size * 0.040
    gap_dalam = size * 0.022
    tebal_hair = size * 0.012

    # Oktagon berlapis: bingkai kuningan -> emerald -> hairline -> emerald inti
    draw.polygon(titik_oktagon(cx, cy, r_luar), fill=BRASS)
    draw.polygon(titik_oktagon(cx, cy, r_luar - tebal_bingkai), fill=EMERALD)
    draw.polygon(titik_oktagon(cx, cy, r_luar - tebal_bingkai - gap_dalam), fill=BRASS_HAIR)
    draw.polygon(
        titik_oktagon(cx, cy, r_luar - tebal_bingkai - gap_dalam - tebal_hair),
        fill=EMERALD,
    )

    if varian in ("tv", "web"):
        # Finial emas
        fr = size * 0.036
        fcy = cy - size * 0.258
        draw.ellipse([cx - fr, fcy - fr, cx + fr, fcy + fr], fill=BRASS_LIGHT)

        # Kubah berlapis: gading luar -> emerald gelap dalam
        kw_luar, kh_luar = size * 0.43, size * 0.50
        tebal_kubah = size * 0.038
        draw.polygon(titik_kubah(cx, cy + size * 0.030, kw_luar, kh_luar), fill=IVORY)
        draw.polygon(
            titik_kubah(
                cx,
                cy + size * 0.036,
                kw_luar - tebal_kubah * 2.0,
                kh_luar - tebal_kubah * 1.9,
            ),
            fill=EMERALD_DEEP,
        )

        # Mihrab / pintu emas berlapis (mulus tanpa sambungan)
        arch_r_luar = size * 0.095
        tebal_arch = size * 0.030
        arch_top_cy = cy + size * 0.118
        arch_bottom = cy + size * 0.228
        draw.polygon(titik_mihrab(cx, arch_top_cy, arch_bottom, arch_r_luar), fill=BRASS_LIGHT)
        draw.polygon(
            titik_mihrab(cx, arch_top_cy, arch_bottom + 2, arch_r_luar - tebal_arch),
            fill=EMERALD_DEEP,
        )
    else:
        # Varian REMOTE: kubah lebar di atas + layar kontrol TV beraksen emas (play)
        fr = size * 0.030
        fcy = cy - size * 0.268
        draw.ellipse([cx - fr, fcy - fr, cx + fr, fcy + fr], fill=BRASS_LIGHT)

        kw_luar, kh_luar = size * 0.40, size * 0.31
        tebal_k = size * 0.032
        draw.polygon(titik_kubah(cx, cy - size * 0.095, kw_luar, kh_luar), fill=IVORY)
        draw.polygon(
            titik_kubah(
                cx,
                cy - size * 0.089,
                kw_luar - tebal_k * 2.0,
                kh_luar - tebal_k * 1.9,
            ),
            fill=EMERALD_DEEP,
        )

        # Layar kontrol Remote TV
        rw = size * 0.48
        rh = size * 0.275
        rx0, ry0 = cx - rw / 2, cy + size * 0.008
        rx1, ry1 = cx + rw / 2, ry0 + rh
        rad = size * 0.056
        draw.rounded_rectangle(
            [rx0, ry0, rx1, ry1],
            radius=rad,
            fill=BG_DARK,
            outline=BRASS_LIGHT,
            width=max(2, int(round(size * 0.028))),
        )
        # Segitiga play emas di tengah layar
        pcy = (ry0 + ry1) / 2.0
        pr = size * 0.068
        draw.polygon(
            [
                (cx - pr * 0.58, pcy - pr),
                (cx - pr * 0.58, pcy + pr),
                (cx + pr * 0.96, pcy),
            ],
            fill=BRASS_LIGHT,
        )


def render_ikon_persegi(
    ukuran: int,
    varian: str,
    bulat: bool = False,
    maskable: bool = False,
) -> Image.Image:
    ss = 4
    s = ukuran * ss
    if bulat:
        img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, s - 1, s - 1], fill=255)
        img.paste(buat_radial_bg(s, s), (0, 0), mask)
        gambar_emblem_masjid(ImageDraw.Draw(img), s / 2, s / 2, s * 0.80, varian=varian)
    else:
        img = buat_radial_bg(s, s)
        draw = ImageDraw.Draw(img)
        if maskable:
            # Safe zone maskable = inner 66%
            gambar_emblem_masjid(draw, s / 2, s / 2, s * 0.62, varian=varian)
        else:
            pad = int(round(s * 0.055))
            rad = int(round(s * 0.16))
            draw.rounded_rectangle(
                [pad, pad, s - pad, s - pad],
                radius=rad,
                outline=BRASS_FRAME,
                width=max(2, int(round(s * 0.012))),
            )
            gambar_emblem_masjid(draw, s / 2, s / 2, s * 0.72, varian=varian)
    return img.resize((ukuran, ukuran), Image.Resampling.LANCZOS)


def render_foreground_adaptif(ukuran: int, varian: str) -> Image.Image:
    """Foreground transparan Adaptive Icon (safe zone 66/108 ≈ 61%)."""
    ss = 4
    s = ukuran * ss
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gambar_emblem_masjid(ImageDraw.Draw(img), s / 2, s / 2, s * 0.58, varian=varian)
    return img.resize((ukuran, ukuran), Image.Resampling.LANCZOS)


def render_banner_tv(lebar: int, tinggi: int) -> Image.Image:
    """Banner 16:9 resmi Android TV Leanback (320×180 xhdpi, 640×360 xxhdpi)."""
    ss = 2
    w, h = lebar * ss, tinggi * ss
    img = buat_radial_bg(w, h)
    draw = ImageDraw.Draw(img)

    pad = int(round(h * 0.06))
    draw.rounded_rectangle(
        [pad, pad, w - pad, h - pad],
        radius=int(round(h * 0.085)),
        outline=BRASS_FRAME,
        width=max(2, int(round(h * 0.010))),
    )

    emblem_size = h * 0.56
    emblem_cx = w * 0.22
    emblem_cy = h * 0.50
    gambar_emblem_masjid(draw, emblem_cx, emblem_cy, emblem_size, varian="tv")

    f_judul = cari_font(700, int(round(h * 0.165)))
    f_sub = cari_font(600, int(round(h * 0.068)))

    tx = int(round(w * 0.39))
    draw.text((tx, int(round(h * 0.34))), "SiMasjid TV", font=f_judul, fill=IVORY)
    draw.text((tx + 2, int(round(h * 0.555))), "LAYAR INFORMASI MASJID", font=f_sub, fill=BRASS_LIGHT)

    return img.resize((lebar, tinggi), Image.Resampling.LANCZOS)


def render_splash(lebar: int, tinggi: int, varian: str, judul: str, subjudul: str) -> Image.Image:
    """Splash screen bersih tanpa white flash untuk Android TV & Remote."""
    img = buat_radial_bg(lebar, tinggi)
    draw = ImageDraw.Draw(img)
    sisi_pendek = min(lebar, tinggi)

    emblem_size = sisi_pendek * 0.28
    emblem_cy = tinggi * 0.43
    gambar_emblem_masjid(draw, lebar / 2, emblem_cy, emblem_size, varian=varian)

    f_judul = cari_font(700, max(16, int(round(sisi_pendek * 0.060))))
    f_sub = cari_font(600, max(10, int(round(sisi_pendek * 0.024))))

    bbox_j = draw.textbbox((0, 0), judul, font=f_judul)
    jw = bbox_j[2] - bbox_j[0]
    jy = emblem_cy + emblem_size * 0.58
    draw.text(((lebar - jw) / 2, jy), judul, font=f_judul, fill=IVORY)

    bbox_s = draw.textbbox((0, 0), subjudul, font=f_sub)
    sw = bbox_s[2] - bbox_s[0]
    sy = jy + (bbox_j[3] - bbox_j[1]) + sisi_pendek * 0.026
    draw.text(((lebar - sw) / 2, sy), subjudul, font=f_sub, fill=BRASS_LIGHT)

    lw = sisi_pendek * 0.11
    ly = sy + (bbox_s[3] - bbox_s[1]) + sisi_pendek * 0.030
    draw.line(
        [(lebar / 2 - lw / 2, ly), (lebar / 2 + lw / 2, ly)],
        fill=BRASS_FRAME,
        width=max(2, int(round(sisi_pendek * 0.004))),
    )

    return img


def simpan(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG", optimize=True)


def tulis_teks(path: Path, isi: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(isi, encoding="utf-8")


SVG_ICON_MASJID = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="68%">
      <stop offset="0%" stop-color="#153527"/>
      <stop offset="100%" stop-color="#0E231A"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <rect x="28" y="28" width="456" height="456" rx="84" fill="none" stroke="#665932" stroke-width="6"/>
  <polygon points="184,82 328,82 430,184 430,328 328,430 184,430 82,328 82,184" fill="#185C3E" stroke="#C99B45" stroke-width="16" stroke-linejoin="round"/>
  <polygon points="191,98 321,98 414,191 414,321 321,414 191,414 98,321 98,191" fill="none" stroke="#787042" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="256" cy="156" r="14" fill="#E8C476"/>
  <path d="M256 174C214 202 182 238 182 280v68h148v-68c0-42-32-78-74-106Z" fill="#0F3424" stroke="#F4F1E8" stroke-width="14" stroke-linejoin="round"/>
  <path d="M224 348v-48c0-17.67 14.33-32 32-32s32 14.33 32 32v48" fill="none" stroke="#E8C476" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""

SVG_ICON_REMOTE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="68%">
      <stop offset="0%" stop-color="#153527"/>
      <stop offset="100%" stop-color="#0E231A"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <rect x="28" y="28" width="456" height="456" rx="84" fill="none" stroke="#665932" stroke-width="6"/>
  <polygon points="184,82 328,82 430,184 430,328 328,430 184,430 82,328 82,184" fill="#185C3E" stroke="#C99B45" stroke-width="16" stroke-linejoin="round"/>
  <polygon points="191,98 321,98 414,191 414,321 321,414 191,414 98,321 98,191" fill="none" stroke="#787042" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="256" cy="146" r="12" fill="#E8C476"/>
  <path d="M256 162c-36 22-68 49-68 80h136c0-31-32-58-68-80Z" fill="#0F3424" stroke="#F4F1E8" stroke-width="12" stroke-linejoin="round"/>
  <rect x="164" y="260" width="184" height="106" rx="22" fill="#0E231A" stroke="#E8C476" stroke-width="12"/>
  <polygon points="238,288 238,340 286,314" fill="#E8C476"/>
</svg>
"""

ADAPTIVE_ICON_XML = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
"""

IC_BG_XML = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0E231A</color>
</resources>
"""

STYLES_XML = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">#185C3E</item>
        <item name="colorPrimaryDark">#0E231A</item>
        <item name="colorAccent">#C99B45</item>
        <item name="android:windowBackground">#0E231A</item>
        <item name="android:statusBarColor">#0E231A</item>
        <item name="android:navigationBarColor">#0E231A</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowBackground">#0E231A</item>
        <item name="android:statusBarColor">#0E231A</item>
        <item name="android:navigationBarColor">#0E231A</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#0E231A</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">#0E231A</item>
        <item name="android:statusBarColor">#0E231A</item>
        <item name="android:navigationBarColor">#0E231A</item>
    </style>
</resources>
"""

STYLES_V31_XML = """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#0E231A</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
        <item name="android:windowSplashScreenBackground">#0E231A</item>
        <item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="android:windowBackground">#0E231A</item>
        <item name="android:statusBarColor">#0E231A</item>
        <item name="android:navigationBarColor">#0E231A</item>
    </style>
</resources>
"""

MIPMAP_SIZES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
FOREGROUND_SIZES = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
LAND_SPLASH_SIZES = {
    "mdpi": (480, 320),
    "hdpi": (800, 480),
    "xhdpi": (1280, 720),
    "xxhdpi": (1600, 960),
    "xxxhdpi": (1920, 1080),
}
PORT_SPLASH_SIZES = {
    "mdpi": (320, 480),
    "hdpi": (480, 800),
    "xhdpi": (720, 1280),
    "xxhdpi": (960, 1600),
    "xxxhdpi": (1280, 1920),
}


def buat_paket_android(app_dir: Path, varian: str, judul: str, subjudul: str, dengan_banner_tv: bool) -> None:
    res = app_dir / "native-android" / "res"

    tulis_teks(res / "mipmap-anydpi-v26" / "ic_launcher.xml", ADAPTIVE_ICON_XML)
    tulis_teks(res / "mipmap-anydpi-v26" / "ic_launcher_round.xml", ADAPTIVE_ICON_XML)
    tulis_teks(res / "values" / "ic_launcher_background.xml", IC_BG_XML)
    tulis_teks(res / "values" / "styles.xml", STYLES_XML)
    tulis_teks(res / "values-v31" / "styles.xml", STYLES_V31_XML)

    for dens, sz in MIPMAP_SIZES.items():
        simpan(render_ikon_persegi(sz, varian), res / f"mipmap-{dens}" / "ic_launcher.png")
        simpan(render_ikon_persegi(sz, varian, bulat=True), res / f"mipmap-{dens}" / "ic_launcher_round.png")
    for dens, sz in FOREGROUND_SIZES.items():
        simpan(render_foreground_adaptif(sz, varian), res / f"mipmap-{dens}" / "ic_launcher_foreground.png")

    if dengan_banner_tv:
        simpan(render_banner_tv(320, 180), res / "drawable-xhdpi" / "tv_banner.png")
        simpan(render_banner_tv(640, 360), res / "drawable-xxhdpi" / "tv_banner.png")

    default_w, default_h = (1280, 720) if dengan_banner_tv else (720, 1280)
    simpan(render_splash(default_w, default_h, varian, judul, subjudul), res / "drawable" / "splash.png")

    for dens, (w, h) in LAND_SPLASH_SIZES.items():
        simpan(render_splash(w, h, varian, judul, subjudul), res / f"drawable-land-{dens}" / "splash.png")
    for dens, (w, h) in PORT_SPLASH_SIZES.items():
        simpan(render_splash(w, h, varian, judul, subjudul), res / f"drawable-port-{dens}" / "splash.png")


def main() -> None:
    tulis_teks(ROOT / "src" / "app" / "icon.svg", SVG_ICON_MASJID)
    simpan(render_ikon_persegi(180, "web"), ROOT / "src" / "app" / "apple-icon.png")

    tulis_teks(ROOT / "public" / "ikon-remote.svg", SVG_ICON_REMOTE)
    simpan(render_ikon_persegi(192, "remote"), ROOT / "public" / "icons" / "remote-192.png")
    simpan(render_ikon_persegi(512, "remote"), ROOT / "public" / "icons" / "remote-512.png")
    simpan(render_ikon_persegi(512, "remote", maskable=True), ROOT / "public" / "icons" / "remote-maskable-512.png")
    simpan(render_ikon_persegi(180, "remote"), ROOT / "public" / "icons" / "remote-apple-180.png")

    tv_dir = ROOT / "clients" / "apps" / "tv"
    tulis_teks(tv_dir / "public" / "icon.svg", SVG_ICON_MASJID)
    simpan(render_ikon_persegi(192, "tv"), tv_dir / "public" / "pwa-192x192.png")
    simpan(render_ikon_persegi(512, "tv"), tv_dir / "public" / "pwa-512x512.png")
    simpan(render_ikon_persegi(512, "tv", maskable=True), tv_dir / "public" / "pwa-maskable-512x512.png")
    simpan(render_ikon_persegi(180, "tv"), tv_dir / "public" / "apple-touch-icon.png")
    buat_paket_android(tv_dir, "tv", "SiMasjid TV", "LAYAR INFORMASI MASJID", dengan_banner_tv=True)

    rem_dir = ROOT / "clients" / "apps" / "remote"
    tulis_teks(rem_dir / "public" / "icon.svg", SVG_ICON_REMOTE)
    simpan(render_ikon_persegi(192, "remote"), rem_dir / "public" / "pwa-192x192.png")
    simpan(render_ikon_persegi(512, "remote"), rem_dir / "public" / "pwa-512x512.png")
    simpan(render_ikon_persegi(512, "remote", maskable=True), rem_dir / "public" / "pwa-maskable-512x512.png")
    simpan(render_ikon_persegi(180, "remote"), rem_dir / "public" / "apple-touch-icon.png")
    buat_paket_android(rem_dir, "remote", "SiMasjid Remote", "KENDALI LAYAR TV MASJID", dengan_banner_tv=False)

    print("✓ Seluruh aset ikon, TV banner, splash screen Android, dan ikon PWA selesai dibuat ulang.")


if __name__ == "__main__":
    main()
