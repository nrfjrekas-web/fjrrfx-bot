# FjrrFX-BOT: pasang lewat GitHub, gratis, banyak akun, push HP
Aplikasi <-> Firestore <-> EA di MT5 pengguna. Tanpa server. Uji di AKUN DEMO dulu.

## 1. Firebase (sekali)
- Authentication: aktifkan Email/Password dan Anonymous (dipakai EA).
- Firestore dibuat. Web app terdaftar. Service account: peran Firebase Admin (cukup untuk deploy rules).
- Untuk push: Project settings > Add app > Android, package `id.fjrrfx.bot` > unduh `google-services.json`.

## 2. Secrets GitHub
FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_APP_ID, FIREBASE_SERVICE_ACCOUNT,
EXPO_PROJECT_ID, EXPO_TOKEN, GOOGLE_SERVICES_JSON (isi seluruh file google-services.json).

## 3. Push HP gratis (sekali)
1. Firebase > Project settings > Service accounts > Generate new private key (file JSON).
2. expo.dev > project fjrrfx-bot > Credentials > Android > Application identifier `id.fjrrfx.bot` > FCM V1 service account key > upload JSON itu.
3. Build APK baru (langkah 5). Di aplikasi: tab Notifikasi > Aktifkan notifikasi HP.
Cara kerja: aplikasi menyimpan token HP di dokumen akun; EA mengirim push langsung ke exp.host. Tidak ada server. EA butuh URL https://exp.host di WebRequest.

## 4. Deploy aturan database
Actions > Deploy Firebase > Run workflow (hijau). Wajib dijalankan ulang bila `firestore.rules` berubah (otomatis saat push).

## 5. Build APK
Actions > Build APK > unduh artifact, pasang. Versi app 1.1.0: APK lama tidak menerima OTA ini, jadi pasang APK baru ini sekali.

## 6. Update tanpa APK baru (OTA)
Ubah tampilan/logika, push ke main: workflow OTA Update terbit otomatis. Perubahan native (paket baru) dan perubahan `version` di app.json butuh APK baru.

## 7. EA di MT5
1. Pakai `ea/FjrrFX-BOT.mq5` (EA gabungan) atau `ea/FjrrFX_Bridge.mq5` (hanya remote + pengaman). Compile (F7).
2. Allow WebRequest: https://identitytoolkit.googleapis.com , https://securetoken.googleapis.com , https://firestore.googleapis.com , https://exp.host (+ https://api.telegram.org bila Telegram).
3. Aplikasi > Hubungkan > Buat kode pairing > Salin. Di EA isi hanya PairCode (ProjectId dan ApiKey sudah tertanam). Kode sekali pakai, berlaku 10 menit. Kosongkan PairCode setelah "Terhubung".

## 8. Banyak akun MT5
Satu EA di satu terminal MT5 = satu akun. Untuk akun lain: pasang MT5 terpisah (instalasi/folder data berbeda), login ke akun itu, pasang EA, buat kode baru di aplikasi. Di dashboard ketuk chip akun di bagian atas untuk berpindah (Dashboard, Riwayat, Risiko, Notifikasi). Beri nama akun di tab Hubungkan. Batas risiko diatur per akun. Jika terminal berganti login ke akun lain, EA meminta pairing baru.

## 9. Telegram (opsional)
@BotFather > /newbot > token; kirim pesan ke bot, buka https://api.telegram.org/bot<TOKEN>/getUpdates untuk chat id; isi di input EA.

## Kuota gratis Firestore
20.000 tulis dan 50.000 baca per hari. Tiap akun yang terhubung memakai sekitar 8.600 tulis dan 17.000 baca per hari (sync 10 detik), jadi paket gratis cukup untuk 2 akun aktif terus-menerus; lebih dari itu perlu paket Blaze atau SyncSeconds lebih besar (mis. 20 detik).

## 10. Banner promosi / support / iklan
Koleksi Firestore `banners` (kelola di Firebase Console > Firestore Database; tidak perlu update aplikasi). Dokumen baru, ID otomatis, field:
- title (string, wajib), subtitle (string), cta (string, mis. "Lihat"), tag (string, mis. "Sponsor" atau "Support")
- imageUrl (string, https), linkUrl (string, https)
- active (boolean, true = tampil), order (number, kecil tampil dulu)
- placement (string: all / dashboard / laporan), startAt dan endAt (timestamp, opsional untuk jadwal tayang)
Hanya tautan https yang dibuka. Banner dimuat sekali per sesi aplikasi; perubahan terlihat setelah aplikasi dibuka ulang. Jalankan Deploy Firebase agar aturan `banners` aktif.

## 11. Melacak kode pairing
Firebase > Firestore > koleksi `pairings`: ID dokumen = kode. Isi: ownerUid, ownerEmail (pemilik kode), used (true setelah dipakai), deviceUid, login, server, claimedAt. Akun yang terbentuk ada di koleksi `accounts` (ownerUid, ownerEmail). Kode 8 karakter acak sengaja dipilih (bukan 6 angka) agar tidak mudah ditebak.

## 12. Batas risiko, reset harian, dan EA offline
- Batas rugi harian (0,1-100%), lot maksimum (0,01-1000), dan posisi maksimum (1-500) diatur sendiri oleh pengguna di tab Risiko. Default akun baru: 5%, 1,0 lot, 10 posisi. Batas dari broker tetap berlaku.
- "Rugi hari ini" kembali 0 dan kunci batas rugi dibuka otomatis tiap pukul 00:00. Zona waktunya diatur lewat input EA `DayResetUTCOffset` (7 = WIB). EA tidak aktif sendiri: setelah reset, tekan Aktifkan EA.
- EA tidak mengirim sinyal lebih dari 30 detik: dashboard menampilkan "EA Offline - cek VPS/MT5 Kamu" dengan tombol Cara perbaiki.
