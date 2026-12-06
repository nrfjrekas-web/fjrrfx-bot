# FjrrFX-BOT + AI — pasang (gratis, tanpa Blaze)

AI memakai Google Gemini (model Flash terbaru; 2.5 Flash sudah deprecated) yang dipanggil dari aplikasi. Kunci API disimpan di cloud (Firestore), bukan di kode/GitHub/APK/HP.

1. Buat kunci gratis di https://aistudio.google.com/apikey (tanpa kartu kredit).
2. Simpan di cloud: Firebase Console > Firestore > koleksi `users` > dokumen dengan ID = UID akun Anda (UID juga tampil di aplikasi: Profil > AI Gemini) > tambah field `geminiKey` (string) berisi kunci. Rules sudah membuat field ini hanya terbaca oleh akun itu sendiri dan tidak bisa diubah dari aplikasi.
3. Push ke GitHub. Workflow Deploy Firebase otomatis men-deploy rules baru (EA boleh kirim data pasar).
4. **Kompilasi ulang EA** di MetaEditor (`FjrrFX-BOT.mq5` / `FjrrFX_Bridge.mq5`), pasang lagi di chart. Input baru `AiSymbol` (default `XAUUSD`): samakan dengan nama simbol di broker (mis. `XAUUSDm`). Logika trading tidak diubah.
5. Opsional: GitHub secret `ADMIN_WA` (mis. 62812xxxxxxx) dan `PRIVACY_URL` (sudah dibaca workflow build/OTA).

Catatan: kuota gratis Gemini terbatas. Di tier gratis, Google dapat memakai isi permintaan untuk meningkatkan produknya; yang dikirim hanya data akun/pasar, bukan kredensial broker. Kunci sempat dimuat di memori app saat dipakai, jadi hanya login dengan akun Anda sendiri.
