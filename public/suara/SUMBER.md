# Asal-usul file suara

Dibuat 11 Desember 2026 dengan ElevenLabs. Dipakai layar TV (PRD §9.2g dan §9.2i, milestone M3).
Saat M3 dibangun, file final dipindah ke `public/suara/` bersama berkas ini.

| File | Model | Suara | Prompt |
|---|---|---|---|
| `nada-pengingat.mp3` | `eleven_text_to_sound_v3` | — | Three soft, warm chime tones descending gently, like a calm public announcement chime in a quiet hall, clean bell-like tone, short natural decay |
| `menjelang.mp3` | `eleven_v4` | Benji (`NjxUGDKwfb4TR2HOM5qG`) | `[calm, unhurried] Sepuluh menit lagi masuk waktu salat.` |
| `jumat.mp3` | `eleven_v4` | Benji | `[calm, unhurried] Khutbah Jumat akan segera dimulai. Mohon tidak berbicara selama khutbah berlangsung.` |
| `iqamah-1-menit.mp3` | `eleven_v4` | Benji | `[calm, unhurried] Iqamah satu menit lagi. Mohon luruskan dan rapatkan shaf.` |
| `salat-dimulai.mp3` | `eleven_v4` | Benji | `[calm, unhurried] Salat akan segera dimulai. Mohon matikan atau senyapkan hape Anda.` |

- File final adalah take 1 dari tiap kalimat. Semua take ada di `kandidat/` (nada 1–4, kalimat 1–2).
  Untuk mengganti, salin take lain dengan nama file final yang sama.
- Flow ElevenLabs: "SiMasjid — suara layar TV" (`RKv8WTxiv8pzV0VJ3ebc`).
- Lisensi: sebelum file ini di-commit ke repo MIT, pastikan paket akun ElevenLabs saat pembuatan
  mengizinkan pemakaian komersial dan distribusi (PRD §15).
- Bacaan Al-Qur'an dan adzan tidak pernah dibuat dengan suara AI.
