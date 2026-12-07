# FjrrFX-BOT + AI — pasang (gratis, tanpa Blaze, tanpa ubah EA)

- **Data pasar** XAUUSD (harga, RSI 14, MA 50, MA 200, MACD, H1) diambil aplikasi dari **TradingView** (nilai indikator langsung dari TradingView, sama dengan chart-nya; cadangan Yahoo Finance), jadi **semua akun langsung dapat analisa** tanpa menambah apa pun di EA. (Jika EA lama yang sudah dipatch masih mengirim data pasar yang baru, data itu dipakai lebih dulu.)
- **Kunci AI satu untuk semua pengguna.** Pengguna baru tidak perlu mengisi kunci.

## Sekali saja (admin)
1. Buat kunci gratis di https://aistudio.google.com/apikey.
2. Firebase Console > Firestore > **Start collection** `appConfig` > Document ID `ai` > field `geminiKey` (string) = kunci. (Opsional: `geminiModel` (string) untuk memaksa model tertentu tanpa build ulang.)
3. Push ke GitHub: workflow Deploy Firebase men-deploy rules (izin baca `appConfig` untuk pengguna yang login).
4. Build APK baru (Actions > Build APK) dan pasang.

Kunci pribadi (`users/{uid}.geminiKey`) tetap diutamakan jika ada.

## Catatan penting
- Semua pengguna yang login dapat membaca kunci bersama itu (aplikasi harus membacanya). Jangan buka pendaftaran ke orang yang tidak dipercaya, dan kuota gratis Gemini dipakai bersama.
- TradingView tidak punya API publik resmi; aplikasi memakai endpoint scanner-nya yang tidak resmi (dan Yahoo sebagai cadangan), jadi bisa berubah/dibatasi, dan ketentuan layanannya melarang pemakaian otomatis berskala besar. Cocok untuk pemakaian pribadi/kecil. Jika gagal, aplikasi menampilkan "Data harga XAUUSD tidak bisa diambil".
- Analisa AI bukan saran keuangan.
