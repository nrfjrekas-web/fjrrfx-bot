import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { call } from "./firebase";

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

// Push FCM hanya di Android build (bukan Expo Go). Daftar notifikasi di tab tetap jalan tanpa ini.
export async function enablePush() {
  if (Platform.OS !== "android") throw new Error("ANDROID_ONLY");
  await Notifications.setNotificationChannelAsync("trade", { name: "Transaksi & risiko", importance: Notifications.AndroidImportance.HIGH });
  const p = await Notifications.requestPermissionsAsync();
  if (!p.granted) throw new Error("DENIED");
  const t = await Notifications.getDevicePushTokenAsync();
  await call("registerPushToken", { token: String(t.data) });
}
