# Pasang lewat GitHub (tanpa install apa pun di PC, kecuali MT5)
1. GitHub: buat repo (Private disarankan). Add file > Upload files > seret isi folder proyek. Jika folder `.github` tidak ikut, buat manual lewat Add file > Create new file dengan nama `.github/workflows/deploy-firebase.yml` dan `.github/workflows/build-apk.yml`, lalu tempel isinya.
2. Firebase Console: buat project, aktifkan Authentication (Email/Password) dan Firestore, daftarkan Web app (salin apiKey, authDomain, projectId, appId).
3. Service account: Project settings > Service accounts > Generate new private key (file JSON). Di Google Cloud Console > IAM, beri akun itu peran: Firebase Admin, Cloud Functions Admin, Service Account User (jika deploy gagal, pesan error menyebut peran yang kurang).
4. Repo > Settings > Secrets and variables > Actions > New repository secret:
   FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, FIREBASE_APP_ID,
   FIREBASE_SERVICE_ACCOUNT (isi seluruh JSON), GOOGLE_SERVICES_JSON (opsional, untuk push).
5. Tab Actions > Deploy Firebase > Run workflow. Tunggu hijau.
6. Actions > Build APK > Run workflow. Unduh artifact `FjrrFX-BOT-apk`, ekstrak, pasang APK di HP (izinkan install dari sumber ini).
7. MT5 (PC/VPS Windows): unduh `ea/FjrrFX_Bridge.mq5` dari repo, lalu ikuti PASANG.md bagian 4.
