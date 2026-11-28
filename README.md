# FjrrFX-BOT — remote & pengaman risiko untuk MT5 (akun real)
Alur: Aplikasi → Cloud Functions → Firestore ← EA MQL5 (di terminal MT5 pengguna). Aplikasi tidak menyimpan kredensial broker.
1. Firebase: aktifkan Auth (Email/Password) dan Firestore. `firebase deploy --only firestore,functions`
2. `apps/mobile/.env` dari `.env.example`; `cd apps/mobile && npm i && npx expo start`
3. EA: salin `ea/FjrrFX_Bridge.mq5` ke MQL5/Experts, compile, isi BaseUrl, whitelist di Options > Expert Advisors, isi PairCode dari aplikasi.
4. UJI DI AKUN DEMO dulu. Belum ada strategi: tulis di `Strategy()` dan wajib cek `OrderAllowed(lot)`.
Belum ada: riwayat transaksi, paket/pembayaran, panel admin, notifikasi FCM, login OTP, rate limit/App Check, command "processing" yang macet belum otomatis gagal.

## Notifikasi
EA mengirim event buka/tutup posisi (dengan profit/loss sebenarnya) dan ringkasan harian; server menyimpannya di Firestore dan mengirim push FCM. Daftar di tab Notifikasi selalu jalan; push HP butuh build Android + `google-services.json` (unduh dari Firebase Console › Project settings › app Android `id.fjrrfx.bot`, taruh di `apps/mobile/`). Notifikasi "EA offline" tidak ada di paket gratis (butuh Cloud Scheduler).

## Sebelum upload ke GitHub
Jangan commit: `.env`, `google-services.json`, kunci service account (sudah di `.gitignore`). Cek `git status` dulu. Pilih lisensi sendiri (tidak ada yang saya tambahkan). Tulis di README repo bahwa ini alat bantu, bukan nasihat keuangan, tanpa jaminan profit.

## Tampilan
Palet dan ikon mengikuti logo (`apps/mobile/assets`). Animasi memakai `Animated` bawaan React Native (tanpa dependensi tambahan): masuk bertahap, denyut status, hitung-naik equity, tombol memantul, logo melayang. Ganti logo dengan menimpa `assets/icon.png`, `adaptive-icon.png`, `splash-icon.png`, `logo.png`.
