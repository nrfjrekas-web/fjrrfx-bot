import { useEffect, useState } from "react";
import { FlatList, Pressable, Switch, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, where } from "firebase/firestore";
import { auth, db } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { accName, useAccount } from "../../src/lib/useAccount";
import { C } from "../../src/theme";

const KINDS = [["open", "Posisi dibuka"], ["close", "Posisi ditutup (profit/loss)"], ["daily", "Ringkasan P/L harian"], ["risk", "Batas rugi tercapai"], ["system", "Info sistem"]] as const;
type N = { id: string; accountId?: string; title: string; body: string; createdAt?: { toDate(): Date } };

export default function Notif() {
  const uid = auth.currentUser!.uid, { acc, accounts, pushToken, enablePush } = useAccount();
  const [items, setItems] = useState<N[]>([]), [msg, setMsg] = useState(""), [ok, setOk] = useState("");
  useEffect(() => onSnapshot(query(collection(db, "notifications"), where("ownerUid", "==", uid), orderBy("createdAt", "desc"), limit(50)),
    (s) => setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))), () => {}), [uid]);
  const toggle = (k: string, v: boolean) => acc && updateDoc(doc(db, "accounts", acc.id), { notif: { open: true, close: true, daily: true, risk: true, system: true, ...(acc.notif ?? {}), [k]: v } }).catch((e) => setMsg(errMsg(e)));
  const turnOn = () => { setMsg(""); setOk(""); enablePush().then(() => setOk("Notifikasi HP aktif di perangkat ini.")).catch((e) => setMsg(errMsg(e))); };
  const label = (id?: string) => { const a = accounts?.find((x) => x.id === id); return a ? accName(a) : ""; };
  return (
    <SafeAreaView style={s.page}>
      <FlatList data={items} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={<View style={{ gap: 10, marginBottom: 12 }}>
          <Text style={s.h}>Notifikasi</Text>
          <AccountSwitcher />
          <Text style={s.mu}>{pushToken ? "Notifikasi HP aktif di perangkat ini." : "Notifikasi HP belum aktif di perangkat ini."} Pengaturan jenis di bawah berlaku untuk {acc ? accName(acc) : "akun terpilih"}.</Text>
          {!pushToken && <Pressable style={s.btn} onPress={turnOn}><Text style={s.btnT}>Aktifkan notifikasi HP</Text></Pressable>}
          {!!msg && <Text style={{ color: C.er }} accessibilityRole="alert">{msg}</Text>}
          {!!ok && <Text style={{ color: C.ok }}>{ok}</Text>}
          {KINDS.map(([k, l]) => (<View key={k} style={s.row}><Text style={s.tx}>{l}</Text><Switch disabled={!acc} value={acc?.notif?.[k] !== false} onValueChange={(v) => toggle(k, v)} trackColor={{ true: C.p }} /></View>))}
          <Text style={[s.h, { fontSize: 16, marginTop: 8 }]}>Terbaru (semua akun)</Text>
        </View>}
        ListEmptyComponent={<Text style={s.mu}>Belum ada notifikasi. Muncul saat posisi dibuka/ditutup atau batas rugi tercapai.</Text>}
        renderItem={({ item: n }) => (<View style={s.li}><Text style={s.tx}>{label(n.accountId) ? `${label(n.accountId)} · ` : ""}{n.title}</Text><Text style={s.mu}>{n.body}</Text><Text style={s.mu}>{n.createdAt?.toDate().toLocaleString("id-ID") ?? ""}</Text></View>)} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "600" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, li: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, gap: 2 },
  btn: { backgroundColor: C.p, borderRadius: 16, padding: 14, alignItems: "center" }, btnT: { color: C.ink, fontWeight: "800" },
});
