import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

// Token Expo Push. EA mengirim push langsung ke exp.host (gratis, tanpa server). Hanya di APK Android.
export async function getPushToken(prompt: boolean): Promise<string | null> {
  if (Platform.OS !== "android") return null;
  await Notifications.setNotificationChannelAsync("trade", { name: "Transaksi & risiko", importance: Notifications.AndroidImportance.HIGH });
  let p = await Notifications.getPermissionsAsync();
  if (!p.granted && prompt) p = await Notifications.requestPermissionsAsync();
  if (!p.granted) return null;
  const projectId = (Constants.expoConfig as any)?.extra?.eas?.projectId ?? (Constants as any).easConfig?.projectId;
  if (!projectId) throw new Error("NO_PROJECT_ID");
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}
