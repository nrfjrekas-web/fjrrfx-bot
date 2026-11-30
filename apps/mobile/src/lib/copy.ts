import { Share } from "react-native";

// Salin ke clipboard. Modul native baru ada di APK terbaru; di APK lama jatuh ke menu Bagikan (ada pilihan Salin).
export async function copyText(text: string): Promise<boolean> {
  try {
    const c = require("expo-clipboard");
    await c.setStringAsync(text);
    return true;
  } catch {
    try { await Share.share({ message: text }); } catch {}
    return false;
  }
}
