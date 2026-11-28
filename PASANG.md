# FjrrFX-BOT: pasang lewat GitHub, gratis (tanpa Cloud Functions)
Alur: Aplikasi <-> Firestore <-> EA di MT5 pengguna. Tidak ada server. Uji di AKUN DEMO dulu.

## 1. Firebase (sekali)
- Authentication > Sign-in method: aktifkan **Email/Password** DAN **Anonymous** (Anonymous dipakai EA).
- Firestore Database sudah dibuat. Web app terdaftar (salin 4 nilai config).
- Service account: Project settings > Service accounts > Generate new private key. Peran IAM: Firebase Admin, Firebase Rules Admin, Cloud Datastore Index Admin.

## 2. Secrets GitHub (Settings > Secrets and variables > Actions)
FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_APP_ID, FIREBASE_SERVICE_ACCOUNT (isi JSON).
Untuk update OTA (langkah 5): EXPO_PROJECT_ID dan EXPO_TOKEN.

## 3. Deploy aturan database
Actions > "Deploy Firebase (rules + indeks, gratis)" > Run workflow. Harus hijau. Jalankan lagi setiap `firestore.rules` berubah (otomatis saat push).

## 4. Build APK (sekali, atau saat ada perubahan native)
Actions > Build APK > Run workflow > unduh artifact `FjrrFX-BOT-apk`, pasang di HP.

## 5. Update langsung ke pengguna (OTA, gratis)
1. Buat akun di expo.dev. Create project: nama **fjrrfx-bot** (slug harus `fjrrfx-bot`). Salin Project ID.
2. expo.dev > Account settings > Access tokens > Create token.
3. Tambahkan secrets `EXPO_PROJECT_ID` dan `EXPO_TOKEN`.
4. Jalankan **Build APK** lagi (APK harus dibangun setelah secret ini ada). Pasang.
5. Seterusnya: ubah kode tampilan/logika, push ke `main`. Workflow "OTA Update" terbit sendiri; aplikasi mengunduh saat dibuka dan menawarkan "Mulai ulang".
Batas: hanya JS/tampilan/gambar. Menambah paket native atau mengubah `version` di app.json butuh APK baru. Paket gratis Expo: 1.000 pengguna aktif/bulan.

## 6. EA di MT5
1. Salin `ea/FjrrFX_Bridge.mq5` ke MQL5/Experts, compile (F7: 0 errors).
2. Tools > Options > Expert Advisors > Allow WebRequest, tambahkan: https://identitytoolkit.googleapis.com , https://securetoken.googleapis.com , https://firestore.googleapis.com (+ https://api.telegram.org bila pakai Telegram). Nyalakan AutoTrading.
3. Aplikasi: Daftar > tab Hubungkan > setujui > Buat kode pairing. Salin ProjectId dan ApiKey yang tampil di sana.
4. Seret EA ke satu chart; isi ProjectId, ApiKey, PairCode. Tab Experts: "Terhubung ke aplikasi". Lalu kosongkan PairCode.

## 7. Notifikasi ke HP gratis (Telegram, opsional)
1. Telegram: chat @BotFather > /newbot > salin token.
2. Kirim pesan apa saja ke bot Anda, buka https://api.telegram.org/bot<TOKEN>/getUpdates, salin angka `chat` > `id`.
3. Isi TelegramToken dan TelegramChatId di input EA. Daftar notifikasi di aplikasi tetap ada.

## 8. Uji di demo
Lot melebihi batas -> EA menutup. Batas rugi 0,5% -> EA menutup dan terkunci. Internet PC mati -> dashboard "EA offline". Tutup semua dari aplikasi -> cek Riwayat dan Notifikasi.

## Kuota gratis Firestore
20.000 tulis dan 50.000 baca per hari. EA sync 10 detik ≈ 8.600 tulis dan 17.000 baca per hari per akun. Cukup untuk 1 akun; jangan turunkan SyncSeconds.
