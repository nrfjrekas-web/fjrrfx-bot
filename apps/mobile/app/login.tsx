import { useState } from "react";
import { Image, Text, TextInput, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../src/lib/firebase";
import { C, brand } from "../src/theme";
import { FadeIn, Float, Glow, PressScale } from "../src/components/anim";

const MSG: Record<string, string> = { "auth/invalid-credential": "Email atau kata sandi salah.", "auth/email-already-in-use": "Email sudah terdaftar. Pilih Masuk.", "auth/weak-password": "Kata sandi minimal 6 karakter.", "auth/invalid-email": "Format email tidak valid." };

export default function Login() {
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const go = async (reg: boolean) => {
    setErr(""); setBusy(true);
    try { await (reg ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email.trim(), pw); }
    catch (e: any) { setErr(MSG[e.code] ?? "Tidak bisa masuk. Periksa koneksi lalu coba lagi."); }
    setBusy(false);
  };
  return (
    <SafeAreaView style={s.page}>
      <View style={s.warn}><Text style={s.warnT}>AKUN REAL — TRANSAKSI MEMAKAI UANG SUNGGUHAN</Text></View>
      <View style={{ padding: 24, gap: 12 }}>
        <FadeIn i={0} style={{ alignItems: "center", height: 220, justifyContent: "center" }}>
          <Glow size={230} color={C.hi} />
          <Float><Image source={require("../assets/logo.png")} style={{ width: 170, height: 170 }} accessibilityLabel="Logo FjrrFX-BOT" /></Float>
        </FadeIn>
        <FadeIn i={1}><Text style={s.mu}>Remote dan pengaman risiko untuk akun MetaTrader 5 Anda.</Text></FadeIn>
        <FadeIn i={2}><TextInput style={s.in} placeholder="Email" placeholderTextColor={C.mu} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} /></FadeIn>
        <FadeIn i={3}><TextInput style={s.in} placeholder="Kata sandi" placeholderTextColor={C.mu} secureTextEntry value={pw} onChangeText={setPw} /></FadeIn>
        {!!err && <Text style={{ color: C.er }} accessibilityRole="alert">{err}</Text>}
        <FadeIn i={4} style={{ gap: 10 }}>
          <PressScale disabled={busy} onPress={() => go(false)} style={[s.btn, busy && { opacity: 0.5 }]}><Text style={s.btnT}>Masuk</Text></PressScale>
          <PressScale disabled={busy} onPress={() => go(true)} style={[s.btn, { backgroundColor: C.raise }]}><Text style={[s.btnT, { color: C.tx }]}>Daftar akun baru</Text></PressScale>
        </FadeIn>
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, mu: { color: C.mu, textAlign: "center" },
  warn: { backgroundColor: "#3a1416", paddingVertical: 6 }, warnT: { color: C.er, textAlign: "center", fontSize: 12, fontWeight: "700" },
  in: { backgroundColor: C.card, color: C.tx, borderRadius: 14, padding: 15, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.p, borderRadius: 16, padding: 16, alignItems: "center" }, btnT: { color: C.ink, fontWeight: "800", fontSize: 15 },
});
