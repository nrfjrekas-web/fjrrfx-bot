import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { sendPasswordResetEmail, signOut } from "firebase/auth";
import { auth } from "../../src/lib/firebase";
import { C } from "../../src/theme";
import { Screen } from "../../src/components/Screen";
import { glass } from "../../src/components/ui";
import { authMsg } from "../../src/lib/errors";
import { useGeminiKey } from "../../src/lib/ai";
import { ADMIN_WA, PLAN, PRIVACY_URL } from "../../src/lib/plan";

type Ic = React.ComponentProps<typeof Ionicons>["name"];

export default function Profile() {
  const r = useRouter(), u = auth.currentUser, email = u?.email ?? "", name = u?.displayName?.trim() || email.split("@")[0] || "Pengguna";
  const gk = useGeminiKey();
  const wa = (text: string) => ADMIN_WA ? Linking.openURL(`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(text)}`).catch(() => Alert.alert("WhatsApp tidak bisa dibuka.")) : Alert.alert("Nomor admin belum diatur", "Isi EXPO_PUBLIC_ADMIN_WA pada konfigurasi aplikasi.");
  const reset = () => Alert.alert("Ganti password", `Tautan ganti password dikirim ke ${email}.`, [{ text: "Batal", style: "cancel" }, { text: "Kirim", onPress: () => sendPasswordResetEmail(auth, email).then(() => Alert.alert("Terkirim", "Cek email Anda.")).catch((e) => Alert.alert("Gagal", authMsg(e))) }]);
  const out = () => Alert.alert("Keluar dari FjrrFX-BOT?", "Anda perlu masuk lagi untuk memakai aplikasi.", [{ text: "Batal", style: "cancel" }, { text: "Logout", style: "destructive", onPress: () => signOut(auth) }]);
  const M: [Ic, string, () => void][] = [
    ["ribbon-outline", "Langganan Saya", () => Alert.alert("Langganan Saya", PLAN.active ? `Paket ${PLAN.name} aktif sampai ${PLAN.until}.` : "Belum ada paket aktif.")],
    ["notifications-outline", "Notifikasi", () => r.push("/(tabs)/notif")],
    ["sparkles-outline", gk ? "AI Gemini · aktif (kunci di cloud)" : "AI Gemini · kunci belum diatur", () => Alert.alert("Kunci AI (Gemini)", gk ? "Kunci tersimpan di cloud dan terbaca. Untuk mengganti, ubah field geminiKey di Firebase Console." : `Kunci disimpan di cloud, bukan di HP.\n\nFirebase Console > Firestore > users > ${auth.currentUser?.uid ?? "<uid>"} > tambah field geminiKey (string) berisi kunci dari aistudio.google.com/apikey.`)],
    ["key-outline", "Ganti Password", reset],
    ["language-outline", "Bahasa", () => Alert.alert("Bahasa", "Saat ini FjrrFX-BOT tersedia dalam Bahasa Indonesia. Bahasa lain menyusul.")],
    ["logo-whatsapp", "Hubungi Admin (WA)", () => wa(`Halo Admin FjrrFX-BOT, saya ${email}. Saya butuh bantuan.`)],
    ["shield-checkmark-outline", "Kebijakan Privasi", () => PRIVACY_URL ? Linking.openURL(PRIVACY_URL) : Alert.alert("Kebijakan Privasi", "Tautan kebijakan privasi belum diatur. Isi EXPO_PUBLIC_PRIVACY_URL.")],
  ];
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        <Text style={s.h}>Profil</Text>
        <View style={[glass, s.card, { alignItems: "center", gap: 6 }]}>
          {u?.photoURL ? <Image source={{ uri: u.photoURL }} style={s.av} /> : <View style={[s.av, { backgroundColor: C.raise, alignItems: "center", justifyContent: "center" }]}><Text style={{ color: C.p, fontSize: 34, fontWeight: "900" }}>{name.charAt(0).toUpperCase()}</Text></View>}
          <Text style={s.name}>{name}</Text><Text style={s.mu}>{email}</Text>
        </View>
        <View style={[glass, s.card, { gap: 10 }]}>
          <View style={s.rowB}><Text style={s.mu}>Status langganan</Text><View style={[s.pill, { backgroundColor: (PLAN.active ? C.ok : C.er) + "26" }]}><Text style={{ color: PLAN.active ? C.ok : C.er, fontWeight: "900", fontSize: 12 }}>{PLAN.active ? `${PLAN.name} Aktif` : "Tidak aktif"}</Text></View></View>
          {PLAN.active && <Text style={s.tx}>Aktif sampai {PLAN.until}</Text>}
          <Pressable onPress={() => wa(`Halo Admin FjrrFX-BOT, saya ${email}. Saya ingin upgrade/perpanjang paket Pro.`)} style={s.up} accessibilityRole="button"><Ionicons name="rocket" size={17} color={C.ink} /><Text style={s.upT}>Upgrade ke Pro</Text></Pressable>
        </View>
        <View style={[glass, { overflow: "hidden" }]}>
          {M.map(([i, l, f], k) => (
            <Pressable key={l} onPress={f} style={[s.item, k > 0 && { borderTopWidth: 1, borderTopColor: C.line }]} accessibilityRole="button">
              <Ionicons name={i} size={21} color={C.p} /><Text style={[s.tx, { flex: 1 }]}>{l}</Text><Ionicons name="chevron-forward" size={18} color={C.mu} />
            </Pressable>
          ))}
        </View>
        <Pressable onPress={out} style={s.logout} accessibilityRole="button"><Ionicons name="log-out-outline" size={20} color="#fff" /><Text style={{ color: "#fff", fontWeight: "900", fontSize: 15 }}>LOGOUT</Text></Pressable>
      </ScrollView>
    </Screen>
  );
}
const s = StyleSheet.create({
  h: { color: C.tx, fontSize: 24, fontWeight: "900" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "700", fontSize: 15 }, name: { color: C.tx, fontSize: 20, fontWeight: "900" },
  card: { padding: 16 }, av: { width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: C.p }, rowB: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }, item: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 15, paddingHorizontal: 16 },
  up: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.p, borderRadius: 14, paddingVertical: 12 }, upT: { color: C.ink, fontWeight: "900", fontSize: 14.5 },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.er, borderRadius: 16, paddingVertical: 15 },
});
