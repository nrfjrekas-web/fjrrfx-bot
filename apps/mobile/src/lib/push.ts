import { Platform } from "react-native";
import Constants from "expo-constants";

// Modul notifikasi dimuat aman: kalau gagal, aplikasi tetap jalan (tanpa push).
let N: any = null;
function lib() {
  if (!N) {
    try {
      N = require("expo-notifications");
      N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    } catch { N = null; }
  }
  return N;
}

// Token Expo Push. EA mengirim push langsung ke exp.host (gratis, tanpa server). Hanya di APK Android.
export async function getPushToken(prompt: boolean): Promise<string | null> {
  const n = lib();
  if (!n || Platform.OS !== "android") return null;
  await n.setNotificationChannelAsync("trade", { name: "Transaksi & risiko", importance: n.AndroidImportance.HIGH });
  let p = await n.getPermissionsAsync();
  if (!p.granted && prompt) p = await n.requestPermissionsAsync();
  if (!p.granted) return null;
  const projectId = (Constants.expoConfig as any)?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
  if (!projectId) throw new Error("NO_PROJECT_ID");
  return (await n.getExpoPushTokenAsync({ projectId })).data;
}
