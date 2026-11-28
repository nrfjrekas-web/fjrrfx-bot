// OTA: perubahan JS/tampilan sampai ke pengguna tanpa APK baru (EAS Update, paket gratis).
// Ganti "version" di app.json hanya bila ada perubahan native; itu menuntut APK baru.
module.exports = ({ config }) => {
  const pid = process.env.EXPO_PROJECT_ID;
  const e = { ...config, android: { ...config.android }, runtimeVersion: { policy: "appVersion" } };
  delete e.android.googleServicesFile; // push FCM tidak dipakai (tanpa server, gratis)
  if (pid) {
    e.updates = { url: `https://u.expo.dev/${pid}`, requestHeaders: { "expo-channel-name": "production" }, checkAutomatically: "ON_LOAD", fallbackToCacheTimeout: 0 };
    e.extra = { ...config.extra, eas: { projectId: pid } };
  }
  return e;
};
