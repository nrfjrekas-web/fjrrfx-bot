import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { Screen } from "../../src/components/Screen";
import { doc, updateDoc } from "firebase/firestore";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { C } from "../../src/theme";
import { db } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { useAccount } from "../../src/lib/accounts";

const F = [["maxDailyLossPct", "Batas rugi harian (%)", 0.1, 100], ["maxLot", "Lot maksimum per posisi", 0.01, 1000], ["maxPositions", "Posisi terbuka maksimum", 1, 500]] as const;

export default function Risk() {
  const { acc } = useAccount();
  const [v, setV] = useState<Record<string, string>>({}), [msg, setMsg] = useState(""), [ok, setOk] = useState(false);
  useEffect(() => { if (acc) setV(Object.fromEntries(Object.entries(acc.risk).map(([k, x]) => [k, String(x)]))); }, [acc?.id]);
  if (!acc) return <Screen><Text style={[s.mu, { padding: 24 }]}>Hubungkan EA dulu di tab Hubungkan.</Text></Screen>;
  const bad = F.find(([k, , a, b]) => !(Number(v[k]) >= a && Number(v[k]) <= b));
  const save = async () => {
    setMsg(""); setOk(false);
    try { await updateDoc(doc(db, "accounts", acc.id), { risk: { maxDailyLossPct: Number(v.maxDailyLossPct), maxLot: Number(v.maxLot), maxPositions: Math.round(Number(v.maxPositions)) } }); setOk(true); }
    catch (e) { setMsg(errMsg(e)); }
  };
  return (
    <Screen>
      <View style={{ padding: 16, gap: 10 }}>
        <AccountSwitcher />
        <Text style={s.h}>Batas risiko</Text>
        <Text style={s.mu}>Anda sendiri yang menentukan batasnya sesuai modal. Dijaga langsung oleh EA di terminal Anda. Saat batas rugi harian tercapai, semua posisi ditutup dan EA terkunci sampai pukul 00:00; setelah itu angka rugi hari ini kembali 0 dan EA bisa diaktifkan lagi.</Text>
        {F.map(([k, label, a, b]) => (
          <View key={k}><Text style={s.mu}>{label} ({a} – {b})</Text>
            <TextInput style={s.in} keyboardType="decimal-pad" value={v[k] ?? ""} onChangeText={(t) => { setOk(false); setV({ ...v, [k]: t.replace(",", ".") }); }} /></View>
        ))}
        {bad && <Text style={{ color: C.er }} accessibilityRole="alert">{bad[1]} harus antara {bad[2]} dan {bad[3]}.</Text>}
        {!bad && (Number(v.maxDailyLossPct) > 10 || Number(v.maxLot) > 5) && <Text style={{ color: C.wn }}>Batas yang tinggi berarti potensi kerugian lebih besar. Pastikan sesuai modal Anda.</Text>}
        {!!msg && <Text style={{ color: C.er }} accessibilityRole="alert">{msg}</Text>}
        {ok && <Text style={{ color: C.ok }}>Tersimpan. EA memakai batas baru dalam sekitar 10 detik.</Text>}
        <Pressable style={[s.btn, bad && { opacity: 0.35 }]} disabled={!!bad} onPress={save}><Text style={s.btnT}>Simpan batas risiko</Text></Pressable>
      </View>
    </Screen>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, mu: { color: C.mu, fontSize: 13 },
  in: { backgroundColor: C.card, color: C.tx, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line, marginTop: 4 },
  btn: { backgroundColor: C.p, borderRadius: 16, padding: 16, alignItems: "center", marginTop: 8 }, btnT: { color: C.ink, fontWeight: "800" },
});
