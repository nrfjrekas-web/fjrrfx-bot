// OTA (EAS Update) + push (FCM via google-services.json, dikirim EA lewat Expo Push gratis).
// Ubah "version" di app.json bila ada perubahan native; itu menuntut APK baru.
const fs = require("fs");
module.exports = ({ config }) => {
  const pid = process.env.EXPO_PROJECT_ID;
  const e = { ...config, owner: process.env.EXPO_OWNER || "jagodigital", android: { ...config.android }, runtimeVersion: { policy: "appVersion" } };
  if (!fs.existsSync(__dirname + "/google-services.json")) delete e.android.googleServicesFile;
  if (pid) {
    e.updates = { url: `https://u.expo.dev/${pid}`, requestHeaders: { "expo-channel-name": "production" }, checkAutomatically: "ON_LOAD", fallbackToCacheTimeout: 0 };
    e.extra = { ...config.extra, eas: { projectId: pid } };
  }
  return e;
};
