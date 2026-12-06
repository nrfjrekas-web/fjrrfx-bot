import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { useAccount } from "../lib/accounts";

// Ikon lonceng (badge angka merah realtime) + ikon AI di pojok kanan atas header.
export function HeaderActions() {
  const { unread } = useAccount(), r = useRouter();
  const badge = unread > 99 ? "99+" : String(unread);
  const btn = { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" } as const;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Pressable onPress={() => r.push("/(tabs)/notif")} style={btn} accessibilityRole="button" accessibilityLabel={unread > 0 ? `Notifikasi, ${badge} belum dibaca` : "Notifikasi"}>
        <Ionicons name="notifications-outline" size={21} color={C.tx} />
        {unread > 0 && (
          <View style={{ position: "absolute", top: -5, right: -5, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: C.er, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: C.bg }}>
            <Text style={{ color: "#fff", fontSize: 10.5, fontWeight: "900" }}>{badge}</Text>
          </View>
        )}
      </Pressable>
      <Pressable onPress={() => r.push("/(tabs)/chat")} style={[btn, { borderColor: C.p + "88" }]} accessibilityRole="button" accessibilityLabel="Fjrr AI">
        <Text style={{ fontSize: 19 }}>✨</Text>
      </Pressable>
    </View>
  );
}
