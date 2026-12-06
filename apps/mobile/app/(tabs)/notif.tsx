import { useCallback, useEffect, useState } from "react";
import { FlatList, Switch, Text, View, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { Screen } from "../../src/components/Screen";
import { GradBtn, glass } from "../../src/components/ui";
import { accName, useAccount } from "../../src/lib/accounts";
import { C } from "../../src/theme";

const KINDS = [["open", "Posisi dibuka"], ["close", "Posisi ditutup (profit/loss)"], ["daily", "Ringkasan P/L harian"], ["risk", "Batas rugi tercapai"], ["system", "Info sistem"]] as const;

export default function Notif() {
  const { acc, accounts, pushToken, enablePush, notifs, markSeen } = useAccount(), [focused, setFocused] = useState(false);
  const [msg, setMsg] = useState(""), [ok, setOk] = useState("");
  useFocusEffect(useCallback(() => { setFocused(true); markSeen(); return () => setFocused(false); }, [markSeen]));
  useEffect(() => { if (focused) markSeen(); }, [focused, notifs.length, markSeen]);
  const toggle = (k: string, v: boolean) => acc && updateDoc(doc(db, "accounts", acc.id), { notif: { open: true, close: true, daily: true, risk: true, system: true, ...(acc.notif ?? {}), [k]: v } }).catch((e) => setMsg(errMsg(e)));
  const turnOn = () => { setMsg(""); setOk(""); enablePush().then(() => setOk("Notifikasi HP aktif di perangkat ini.")).catch((e) => setMsg(errMsg(e))); };
  const label = (id?: string) => { const a = accounts?.find((x) => x.id === id); return a ? accName(a) : ""; };
  return (
    <Screen>
      <FlatList data={notifs} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16, paddingBottom: 30 }} showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View style={{ gap: 12, marginBottom: 12 }}>
          <Text style={s.h}>Notifikasi</Text>
          <AccountSwitcher />
          <Text style={s.mu}>{pushToken ? "Notifikasi HP aktif di perangkat ini." : "Notifikasi HP belum aktif di perangkat ini."} Pengaturan jenis di bawah berlaku untuk {acc ? accName(acc) : "akun terpilih"}.</Text>
          {!pushToken && <GradBtn t="Aktifkan notifikasi HP" icon="notifications" onPress={turnOn} />}
          {!!msg && <Text style={{ color: C.er }} accessibilityRole="alert">{msg}</Text>}
          {!!ok && <Text style={{ color: C.ok }}>{ok}</Text>}
          <View style={[glass, { padding: 14, gap: 10 }]}>{KINDS.map(([k, l]) => (<View key={k} style={s.row}><Text style={s.tx}>{l}</Text><Switch disabled={!acc} value={acc?.notif?.[k] !== false} onValueChange={(v) => toggle(k, v)} trackColor={{ true: C.p, false: C.line }} thumbColor={C.tx} /></View>))}</View>
          <Text style={[s.h, { fontSize: 17, marginTop: 4 }]}>Terbaru (semua akun)</Text>
        </View>}
        ListEmptyComponent={<Text style={s.mu}>Belum ada notifikasi. Muncul saat posisi dibuka/ditutup atau batas rugi tercapai.</Text>}
        renderItem={({ item: n }) => (<View style={s.li}><Text style={s.tx}>{label(n.accountId) ? `${label(n.accountId)} · ` : ""}{n.title}</Text><Text style={s.mu}>{n.body}</Text><Text style={s.mu}>{n.createdAt?.toDate().toLocaleString("id-ID") ?? ""}</Text></View>)} />
    </Screen>
  );
}
const s = StyleSheet.create({
  h: { color: C.tx, fontSize: 24, fontWeight: "900" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, li: { paddingVertical: 11, borderTopWidth: 1, borderTopColor: C.line, gap: 2 },
});
