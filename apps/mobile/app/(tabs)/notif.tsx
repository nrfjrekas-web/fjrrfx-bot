import { useEffect, useState } from "react";
import { Alert, FlatList, Pressable, Switch, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, doc, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { auth, call, db } from "../../src/lib/firebase";
import { enablePush } from "../../src/lib/push";
import { C } from "../../src/theme";

const KINDS = [["open", "Posisi dibuka"], ["close", "Posisi ditutup (profit/loss)"], ["daily", "Ringkasan P/L harian"], ["risk", "Batas rugi tercapai"], ["system", "Info sistem"]] as const;
type N = { id: string; kind: string; title: string; body: string; createdAt?: { toDate(): Date } };

export default function Notif() {
  const uid = auth.currentUser!.uid;
  const [items, setItems] = useState<N[]>([]);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const a = onSnapshot(query(collection(db, "notifications"), where("ownerUid", "==", uid), orderBy("createdAt", "desc"), limit(50)), (s) => setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))));
    const b = onSnapshot(doc(db, "users", uid), (s) => setPrefs(s.data()?.notif ?? {}));
    return () => { a(); b(); };
  }, [uid]);
  const toggle = (k: string, v: boolean) => call("setNotifPrefs", { ...prefs, [k]: v }).catch(() => Alert.alert("Gagal menyimpan", "Periksa koneksi lalu coba lagi."));
  const push = () => enablePush().then(() => Alert.alert("Aktif", "Notifikasi HP diaktifkan di perangkat ini.")).catch((e) =>
    Alert.alert("Tidak bisa mengaktifkan", e.message === "DENIED" ? "Izin notifikasi ditolak. Aktifkan dari pengaturan HP." : "Butuh aplikasi hasil build Android (bukan Expo Go) dan google-services.json."));
  return (
    <SafeAreaView style={s.page}>
      <FlatList data={items} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={<View style={{ gap: 10, marginBottom: 12 }}>
          <Text style={s.h}>Notifikasi</Text>
          <Pressable style={s.btn} onPress={push}><Text style={s.btnT}>Aktifkan notifikasi HP</Text></Pressable>
          {KINDS.map(([k, l]) => (<View key={k} style={s.row}><Text style={s.tx}>{l}</Text><Switch value={prefs[k] !== false} onValueChange={(v) => toggle(k, v)} trackColor={{ true: C.p }} /></View>))}
          <Text style={[s.h, { fontSize: 16, marginTop: 8 }]}>Terbaru</Text>
        </View>}
        ListEmptyComponent={<Text style={s.mu}>Belum ada notifikasi. Muncul saat posisi dibuka/ditutup atau batas rugi tercapai.</Text>}
        renderItem={({ item: n }) => (
          <View style={s.li}><Text style={s.tx}>{n.title}</Text><Text style={s.mu}>{n.body}</Text><Text style={s.mu}>{n.createdAt?.toDate().toLocaleString("id-ID") ?? ""}</Text></View>
        )} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "600" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  btn: { backgroundColor: C.p, borderRadius: 14, padding: 14, alignItems: "center" }, btnT: { color: C.ink, fontWeight: "800" },
  li: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, gap: 2 },
});
