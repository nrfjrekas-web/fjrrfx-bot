# Cara pasang FjrrFX-BOT dari awal (uji di AKUN DEMO dulu)

## 0. Siapkan di PC
- Node.js 20 atau 22 (nodejs.org), Git (opsional), MetaTrader 5 dari broker Anda (login akun DEMO).
- Firebase CLI: `npm i -g firebase-tools`
- HP Android: pasang Expo Go dari Play Store (satu Wi-Fi dengan PC).
- Ekstrak `fjrrfx-bot-project.zip`, buka terminal di folder `fjrrfx-bot`.

## 1. Buat project Firebase (gratis)
1. console.firebase.google.com > Add project (nama bebas, Analytics boleh mati).
2. Build > Authentication > Get started > Sign-in method > Email/Password > Enable.
3. Build > Firestore Database > Create database > production mode. Lokasi tidak bisa diubah nanti (mis. asia-southeast2 Jakarta).
4. Project settings (ikon roda gigi) > Your apps > ikon Web `</>` > daftarkan app > salin 4 nilai: apiKey, authDomain, projectId, appId.

## 2. Deploy server
    firebase login
    firebase use --add            # pilih project tadi, alias: default
    cd functions && npm i && npm run build && cd ..
    firebase deploy --only firestore,functions
Jika deploy menolak karena butuh billing, upgrade ke Blaze dan pasang Budget alert kecil. Indeks Firestore butuh beberapa menit.
Cek: buka `https://us-central1-PROJECT_ID.cloudfunctions.net/eaSync` di browser. Tulisan "BAD_REQUEST" berarti server hidup.

## 3. Jalankan aplikasi
    cd apps/mobile
    copy .env.example .env        # Mac/Linux: cp
Isi `.env` dengan 4 nilai dari langkah 1.4, lalu:
    npm i
    npx expo install --fix
    npx expo install expo-linking expo-constants
    npx expo start
Scan QR dengan Expo Go. Jika QR gagal terhubung: `npx expo start --tunnel`.

## 4. Pasang EA di MT5
1. MT5: File > Open Data Folder > MQL5 > Experts. Salin `ea/FjrrFX_Bridge.mq5` ke sana.
2. Buka file itu (MetaEditor), ubah `BaseUrl` menjadi `https://us-central1-PROJECT_ID.cloudfunctions.net` (tanpa garis miring di akhir). Tekan F7: harus 0 errors.
3. MT5: Tools > Options > Expert Advisors > centang Allow WebRequest for listed URL > tambahkan URL yang sama. Nyalakan tombol AutoTrading (hijau).
4. Di aplikasi: Daftar (email + sandi) > tab Hubungkan > Saya mengerti dan setuju > Buat kode pairing.
5. MT5: seret EA FjrrFX_Bridge dari Navigator ke satu chart, tab Inputs isi `PairCode`, centang Allow Algo Trading di tab Common > OK.
6. Tab Experts harus menulis "Terhubung ke aplikasi". Dashboard terisi equity dalam sekitar 10 detik. Setelah itu kosongkan PairCode.
7. Tab Risiko: atur batas. Dashboard: Aktifkan EA.

## 5. Uji di demo
- Buka posisi manual dengan lot di atas batas: EA harus menutupnya.
- Set batas rugi 0,5% lalu picu kerugian: EA menutup semua dan terkunci sampai besok.
- Matikan internet PC: dashboard "EA offline", tombol terkunci.
- Tutup semua dari aplikasi; cek tab Riwayat dan Notifikasi.

## 6. Notifikasi push HP (opsional)
1. Firebase Console > Project settings > Add app > Android, package `id.fjrrfx.bot`; unduh `google-services.json` ke `apps/mobile/`.
2. Build APK (bukan Expo Go): `npx eas-cli login` lalu `npx eas-cli build -p android --profile preview`. File itu di-gitignore, jadi unggah sebagai EAS file secret atau build lokal.
3. Aplikasi > tab Notifikasi > Aktifkan notifikasi HP.

## 7. Upload ke GitHub
    git init && git add . && git status     # pastikan tidak ada .env / google-services.json
    git commit -m "FjrrFX-BOT" 
Buat repo kosong di GitHub, lalu `git remote add origin <url>` dan `git push -u origin main`. Pilih lisensi sendiri.

## Masalah umum
- "Component auth has not been registered yet": minta `metro.config.js` (Firebase + Expo).
- Deploy menolak Node: ubah `engines.node` di `functions/package.json` ke 22.
- EA: "HTTP -1" atau error 4060: URL belum ada di daftar WebRequest.
- Kode pairing ditolak: kedaluwarsa (10 menit) atau sudah dipakai; buat ulang.
- Kuota gratis: SyncSeconds jangan diturunkan dari 10.
