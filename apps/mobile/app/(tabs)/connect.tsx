import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import { doc, serverTimestamp, setDoc, Timestamp } from "firebase/firestore";
import { C } from "../../src/theme";
import { auth, db } from "../../src/lib/firebase";
import { useAccount } from "../../src/lib/useAccount";

function makeCode(len = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function Connect() {
  const { consent, acc } = useAccount();
  const [code, setCode] = useState<string>();
  const [loading, setLoading] = useState(false);

  const fail = (msg = "Periksa koneksi lalu coba lagi.") => Alert.alert("Gagal", msg);

  const handleAcceptRisk = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return fail("Silakan login terlebih dahulu.");
    setLoading(true);
    try {
      await setDoc(
        doc(db, "users", uid),
        {
          riskAccepted: true,
          consent: true,
          riskAcceptedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      fail();
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePairingCode = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return fail("Silakan login terlebih dahulu.");
    setLoading(true);
    try {
      const newCode = makeCode(8);
      const expiresAt = Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000));
      await setDoc(doc(db, "pairings", newCode), {
        code: newCode,
        ownerUid: uid,
        used: false,
        createdAt: serverTimestamp(),
        expiresAt,
      });
      setCode(newCode);
    } catch {
      fail();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={s.h}>Hubungkan EA MetaTrader 5</Text>
        {!consent ? (
          <View style={s.card}>
            <Text style={s.t}>Pernyataan risiko</Text>
            <Text style={s.mu}>
              Trading forex dengan margin berisiko tinggi dan dapat menyebabkan kehilangan seluruh modal. Aplikasi ini adalah alat bantu kendali dan pengaman, bukan nasihat keuangan, tidak menjamin keuntungan, dan tidak memegang dana atau kata sandi broker Anda. Anda bertanggung jawab penuh atas setiap transaksi di akun Anda. Uji dulu di akun demo.
            </Text>
            <Pressable style={s.btn} disabled={loading} onPress={handleAcceptRisk}>
              <Text style={s.btnT}>{loading ? "Menyimpan..." : "Saya mengerti dan setuju"}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={s.card}>
              <Text style={s.t}>{acc ? "Terhubung" : "Belum terhubung"}</Text>
              <Text style={s.mu}>
                {acc ? `Akun ${acc.login} · ${acc.server}` : "Ikuti tiga langkah di bawah."}
              </Text>
            </View>
            <View style={s.card}>
              <Text style={s.mu}>
                1. Salin ea/FjrrFX_Bridge.mq5 ke MQL5/Experts, lalu compile di MetaEditor.{"\n"}
                2. Buat kode di bawah, tempel ke input PairCode EA, lalu pasang EA ke satu chart. Kode berlaku 10 menit dan sekali pakai.
              </Text>
              <Pressable style={s.btn} disabled={loading} onPress={handleCreatePairingCode}>
                <Text style={s.btnT}>{loading ? "Membuat kode..." : "Buat kode pairing"}</Text>
              </Pressable>
              {code && (
                <Text selectable style={s.code}>
                  {code}
                </Text>
              )}
            </View>
          </>
        )}
        <Pressable style={[s.btn, { backgroundColor: C.raise }]} onPress={() => signOut(auth)}>
          <Text style={[s.btnT, { color: C.tx }]}>Keluar</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  h: { color: C.tx, fontSize: 22, fontWeight: "800" },
  t: { color: C.tx, fontWeight: "700", fontSize: 16 },
  mu: { color: C.mu, fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.p, borderRadius: 16, padding: 16, alignItems: "center" },
  btnT: { color: C.ink, fontWeight: "800" },
  code: { color: C.hi, fontSize: 34, fontWeight: "800", letterSpacing: 6, textAlign: "center", fontVariant: ["tabular-nums"] },
});
