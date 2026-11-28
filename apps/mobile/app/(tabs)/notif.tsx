import { useEffect, useState } from "react";
import { FlatList, Switch, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { auth, db } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { useAccount } from "../../src/lib/useAccount";
import { C } from "../../src/theme";

const KINDS = [["open", "Posisi dibuka"], ["close", "Posisi ditutup (profit/loss)"], ["daily", "Ringkasan P/L harian"], ["risk", "Batas rugi tercapai"], ["system", "Info sistem"]] as const;
type N = { id: string; title: string; body: string; createdAt?: { toDate(): Date } };

export default function Notif() {
  const uid = auth.currentUser!.uid, { acc } = useAccount();
  const [items, setItems] = useState<N[]>([]), [msg, setMsg] = useState("");
  useEffect(() => onSnapshot(query(collection(db, "notifications"), where("ownerUid", "==", uid), orderBy("createdAt", "desc"), limit(50)),
    (s) => setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))), () => {}), [uid]);
  const toggle = (k: string, v: boolean) => acc && updateDoc(doc(db, "accounts", acc.id), { notif: { open: true, close: true, daily: true, risk: true, system: true, ...(acc.notif ?? {}), [k]: v } }).catch((e) => setMsg(errMsg(e)));
  return (
    <SafeAreaView style={s.page}>
      <FlatList data={items} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={<View style={{ gap: 10, marginBottom: 12 }}>
          <Text style={s.h}>Notifikasi</Text>
          <Text style={s.mu}>Daftar di bawah muncul saat aplikasi dibuka. Untuk notifikasi ke HP secara gratis, isi TelegramToken dan TelegramChatId di EA (lihat README).</Text>
          {!!msg && <Text style={{ color: C.er }}>{msg}</Text>}
          {KINDS.map(([k, l]) => (<View key={k} style={s.row}><Text style={s.tx}>{l}</Text><Switch disabled={!acc} value={acc?.notif?.[k] !== false} onValueChange={(v) => toggle(k, v)} trackColor={{ true: C.p }} /></View>))}
          <Text style={[s.h, { fontSize: 16, marginTop: 8 }]}>Terbaru</Text>
        </View>}
        ListEmptyComponent={<Text style={s.mu}>Belum ada notifikasi. Muncul saat posisi dibuka/ditutup atau batas rugi tercapai.</Text>}
        renderItem={({ item: n }) => (<View style={s.li}><Text style={s.tx}>{n.title}</Text><Text style={s.mu}>{n.body}</Text><Text style={s.mu}>{n.createdAt?.toDate().toLocaleString("id-ID") ?? ""}</Text></View>)} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "600" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, li: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, gap: 2 },
});
