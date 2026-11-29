import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc, Timestamp } from "firebase/firestore";
import * as Crypto from "expo-crypto";
import { C } from "../../src/theme";
import { auth, db, FB } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { Acc, accName, useAccount } from "../../src/lib/useAccount";

const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from(Crypto.getRandomBytes(8), (b) => A[b % 32]).join("");

function Row({ a, onErr }: { a: Acc; onErr: (m: string) => void }) {
  const { rename, remove, select, acc } = useAccount();
  const [name, setName] = useState(a.nickname ?? "");
  const del = () => Alert.alert(`Hapus ${accName(a)}?`, "Akun hilang dari aplikasi. Lepas juga EA dari chart MT5, atau buat kode pairing baru untuk menyambungkannya lagi.", [{ text: "Batal", style: "cancel" }, { text: "Hapus", style: "destructive", onPress: () => remove(a.id).catch((e) => onErr(errMsg(e))) }]);
  return (
    <View style={s.acc}>
      <Pressable onPress={() => select(a.id)}><Text style={s.t}>{accName(a)}{acc?.id === a.id ? "  ✓ dipantau" : ""}</Text><Text style={s.mu}>Login {a.login} · {a.server}</Text></Pressable>
      <TextInput style={s.in} placeholder="Nama akun (mis. Akun A)" placeholderTextColor={C.mu} maxLength={30} value={name} onChangeText={setName} />
      <View style={s.row}>
        <Pressable style={[s.btn, s.ghost]} onPress={() => rename(a.id, name).catch((e) => onErr(errMsg(e)))}><Text style={[s.btnT, { color: C.tx }]}>Simpan nama</Text></Pressable>
        <Pressable style={[s.btn, { backgroundColor: "#B4313D" }]} onPress={del}><Text style={[s.btnT, { color: "#fff" }]}>Hapus</Text></Pressable>
      </View>
    </View>
  );
}

export default function Connect() {
  const { consent, accounts, acceptRisk } = useAccount();
  const [code, setCode] = useState<string>(), [claimed, setClaimed] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => { if (!code) return; setClaimed(false); return onSnapshot(doc(db, "pairings", code), (s) => setClaimed(!!s.data()?.used), () => {}); }, [code]);
  const run = async (f: () => Promise<void>) => { setMsg(""); setBusy(true); try { await f(); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const newCode = () => run(async () => {
    const c = makeCode();
    await setDoc(doc(db, "pairings", c), { ownerUid: auth.currentUser!.uid, used: false, deviceUid: null, createdAt: serverTimestamp(), expiresAt: Timestamp.fromMillis(Date.now() + 10 * 60000) });
    setCode(c);
  });
  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={s.h}>Akun MetaTrader 5</Text>
        {!!msg && <View style={s.err}><Text style={{ color: C.er }} accessibilityRole="alert">{msg}</Text></View>}
        {!consent ? (
          <View style={s.card}>
            <Text style={s.t}>Pernyataan risiko</Text>
            <Text style={s.mu}>Trading forex dengan margin berisiko tinggi dan dapat menyebabkan kehilangan seluruh modal. Aplikasi ini adalah alat bantu kendali dan pengaman, bukan nasihat keuangan, tidak menjamin keuntungan, dan tidak memegang dana atau kata sandi broker Anda. Anda bertanggung jawab penuh atas setiap transaksi di akun Anda. Uji dulu di akun demo.</Text>
            <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy} onPress={() => run(acceptRisk)}><Text style={s.btnT}>{busy ? "Menyimpan…" : "Saya mengerti dan setuju"}</Text></Pressable>
          </View>
        ) : (
          <>
            {accounts?.map((a) => <Row key={a.id} a={a} onErr={setMsg} />)}
            <View style={s.card}>
              <Text style={s.t}>{accounts?.length ? "Tambah akun lain" : "Sambungkan akun pertama"}</Text>
              <Text style={s.mu}>Satu EA di satu terminal MT5 = satu akun. Untuk akun lain, pasang EA di terminal MT5 lain (instalasi terpisah) lalu buat kode baru.{"\n"}1. Salin EA ke MQL5/Experts, compile (F7).{"\n"}2. Tools › Options › Expert Advisors › Allow WebRequest: https://identitytoolkit.googleapis.com, https://securetoken.googleapis.com, https://firestore.googleapis.com, https://exp.host{"\n"}3. Pasang EA ke satu chart, isi input di bawah dan PairCode. Kode berlaku 10 menit, sekali pakai.</Text>
              <Text style={s.mu}>ProjectId</Text><Text selectable style={s.mono}>{FB.projectId}</Text>
              <Text style={s.mu}>ApiKey</Text><Text selectable style={s.mono}>{FB.apiKey}</Text>
              <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy} onPress={newCode}><Text style={s.btnT}>{busy ? "Membuat kode…" : "Buat kode pairing"}</Text></Pressable>
              {code && !claimed && <Text selectable style={s.code}>{code}</Text>}
              {code && !claimed && <Text style={s.mu}>Menunggu EA mengklaim kode…</Text>}
              {code && claimed && <Text style={{ color: C.ok, fontWeight: "700" }}>EA terhubung. Akun muncul di daftar dalam beberapa detik.</Text>}
            </View>
          </>
        )}
        <Pressable style={[s.btn, s.ghost]} onPress={() => signOut(auth)}><Text style={[s.btnT, { color: C.tx }]}>Keluar</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, t: { color: C.tx, fontWeight: "700", fontSize: 16 }, mu: { color: C.mu, fontSize: 13, lineHeight: 19 },
  mono: { color: C.hi, fontSize: 12, fontFamily: "monospace" }, err: { backgroundColor: "#3a1416", borderRadius: 12, padding: 12 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line }, acc: { backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 8, borderWidth: 1, borderColor: C.line },
  in: { backgroundColor: C.bg, color: C.tx, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.line }, row: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, backgroundColor: C.p, borderRadius: 16, padding: 14, alignItems: "center" }, ghost: { backgroundColor: C.raise }, btnT: { color: C.ink, fontWeight: "800" },
  code: { color: C.hi, fontSize: 34, fontWeight: "800", letterSpacing: 6, textAlign: "center", fontVariant: ["tabular-nums"] },
});
