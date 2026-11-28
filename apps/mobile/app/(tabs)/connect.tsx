import { useState } from "react";
import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc, Timestamp } from "firebase/firestore";
import * as Crypto from "expo-crypto";
import { C } from "../../src/theme";
import { auth, db, FB } from "../../src/lib/firebase";
import { errMsg } from "../../src/lib/errors";
import { useAccount } from "../../src/lib/useAccount";

const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => Array.from(Crypto.getRandomBytes(8), (b) => A[b % 32]).join("");

export default function Connect() {
  const { consent, acc, acceptRisk } = useAccount();
  const [code, setCode] = useState<string>(), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const run = async (f: () => Promise<void>) => { setMsg(""); setBusy(true); try { await f(); } catch (e) { setMsg(errMsg(e)); } setBusy(false); };
  const newCode = () => run(async () => {
    const c = makeCode();
    await setDoc(doc(db, "pairings", c), { ownerUid: auth.currentUser!.uid, used: false, deviceUid: null, createdAt: serverTimestamp(), expiresAt: Timestamp.fromMillis(Date.now() + 10 * 60000) });
    setCode(c);
  });
  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={s.h}>Hubungkan EA MetaTrader 5</Text>
        {!!msg && <View style={s.err}><Text style={{ color: C.er }} accessibilityRole="alert">{msg}</Text></View>}
        {!consent ? (
          <View style={s.card}>
            <Text style={s.t}>Pernyataan risiko</Text>
            <Text style={s.mu}>Trading forex dengan margin berisiko tinggi dan dapat menyebabkan kehilangan seluruh modal. Aplikasi ini adalah alat bantu kendali dan pengaman, bukan nasihat keuangan, tidak menjamin keuntungan, dan tidak memegang dana atau kata sandi broker Anda. Anda bertanggung jawab penuh atas setiap transaksi di akun Anda. Uji dulu di akun demo.</Text>
            <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy} onPress={() => run(acceptRisk)}><Text style={s.btnT}>{busy ? "Menyimpan…" : "Saya mengerti dan setuju"}</Text></Pressable>
          </View>
        ) : (
          <>
            <View style={s.card}>
              <Text style={s.t}>{acc ? "Terhubung" : "Belum terhubung"}</Text>
              <Text style={s.mu}>{acc ? `Akun ${acc.login} · ${acc.server}` : "Ikuti langkah di bawah."}</Text>
            </View>
            <View style={s.card}>
              <Text style={s.mu}>1. Salin ea/FjrrFX_Bridge.mq5 ke MQL5/Experts dan compile (F7).{"\n"}2. Di MT5 › Tools › Options › Expert Advisors › Allow WebRequest, tambahkan 3 URL: https://identitytoolkit.googleapis.com, https://securetoken.googleapis.com, https://firestore.googleapis.com{"\n"}3. Pasang EA ke satu chart, isi input di bawah, lalu PairCode dari tombol ini. Kode berlaku 10 menit, sekali pakai.</Text>
              <Text style={s.mu}>ProjectId</Text><Text selectable style={s.mono}>{FB.projectId}</Text>
              <Text style={s.mu}>ApiKey</Text><Text selectable style={s.mono}>{FB.apiKey}</Text>
              <Pressable style={[s.btn, busy && { opacity: 0.5 }]} disabled={busy} onPress={newCode}><Text style={s.btnT}>{busy ? "Membuat kode…" : "Buat kode pairing"}</Text></Pressable>
              {code && !acc && <Text selectable style={s.code}>{code}</Text>}
              {code && !acc && <Text style={s.mu}>Menunggu EA mengklaim kode…</Text>}
            </View>
          </>
        )}
        <Pressable style={[s.btn, { backgroundColor: C.raise }]} onPress={() => signOut(auth)}><Text style={[s.btnT, { color: C.tx }]}>Keluar</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, t: { color: C.tx, fontWeight: "700", fontSize: 16 }, mu: { color: C.mu, fontSize: 13, lineHeight: 19 },
  mono: { color: C.hi, fontSize: 12, fontFamily: "monospace" }, err: { backgroundColor: "#3a1416", borderRadius: 12, padding: 12 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.p, borderRadius: 16, padding: 16, alignItems: "center" }, btnT: { color: C.ink, fontWeight: "800" },
  code: { color: C.hi, fontSize: 34, fontWeight: "800", letterSpacing: 6, textAlign: "center", fontVariant: ["tabular-nums"] },
});
