import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../src/lib/firebase";
import { C, brand } from "../src/theme";
import { authMsg } from "../src/lib/errors";
import { FadeIn, Float, Glow } from "../src/components/anim";
import { Screen } from "../src/components/Screen";
import { GradBtn, glass } from "../src/components/ui";

export default function Login() {
  const [reg, setReg] = useState(false), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false), [err, setErr] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false), [focus, setFocus] = useState("");
  const submit = async () => {
    setErr(""); setOk("");
    if (!email.includes("@")) return setErr("Isi email dengan benar.");
    if (pw.length < 6) return setErr("Kata sandi minimal 6 karakter.");
    if (reg && pw !== pw2) return setErr("Ulangi kata sandi belum sama.");
    setBusy(true);
    try { await (reg ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(auth, email.trim(), pw); }
    catch (e: any) { setErr(authMsg(e)); }
    setBusy(false);
  };
  const forgot = async () => {
    setErr(""); setOk("");
    if (!email.includes("@")) return setErr("Isi email dulu, lalu ketuk Lupa kata sandi.");
    try { await sendPasswordResetEmail(auth, email.trim()); setOk("Tautan atur ulang kata sandi dikirim ke email Anda."); } catch (e: any) { setErr(authMsg(e)); }
  };
  const field = (k: string) => [s.field, focus === k && s.fieldOn];
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 40, gap: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <FadeIn i={0} style={{ alignItems: "center", height: 230, justifyContent: "center" }}>
            <Glow size={250} color={C.hi} />
            <Float><Image source={require("../assets/logo.png")} style={{ width: 176, height: 176 }} accessibilityLabel="Logo FjrrFX-BOT" /></Float>
          </FadeIn>
          <FadeIn i={1}>
            <Text style={s.brand}>FjrrFX<Text style={{ color: C.hi }}>-BOT</Text></Text>
            <Text style={s.tag}>Trading Forex Otomatis, Dikontrol Dari HP</Text>
          </FadeIn>
          <FadeIn i={2}>
            <View style={[s.seg, glass]}>
              {([[false, "Masuk"], [true, "Daftar"]] as const).map(([v, l]) => (
                <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: reg === v }} onPress={() => { setReg(v); setErr(""); setOk(""); }} style={[s.segB, reg === v && s.segOn]}>
                  <Text style={[s.segT, reg === v && { color: C.ink }]}>{l}</Text>
                </Pressable>
              ))}
            </View>
          </FadeIn>
          <FadeIn i={3} style={{ gap: 12 }}>
            <View style={field("e")}><Ionicons name="mail-outline" size={20} color={focus === "e" ? C.hi : C.mu} /><TextInput style={s.in} placeholder="Email" placeholderTextColor={C.mu} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} onFocus={() => setFocus("e")} onBlur={() => setFocus("")} /></View>
            <View style={field("p")}><Ionicons name="lock-closed-outline" size={20} color={focus === "p" ? C.hi : C.mu} /><TextInput style={s.in} placeholder="Kata sandi" placeholderTextColor={C.mu} secureTextEntry={!show} autoCapitalize="none" value={pw} onChangeText={setPw} onFocus={() => setFocus("p")} onBlur={() => setFocus("")} />
              <Pressable onPress={() => setShow(!show)} accessibilityLabel={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} hitSlop={10}><Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={21} color={C.mu} /></Pressable></View>
            {reg && <View style={field("q")}><Ionicons name="shield-checkmark-outline" size={20} color={focus === "q" ? C.hi : C.mu} /><TextInput style={s.in} placeholder="Ulangi kata sandi" placeholderTextColor={C.mu} secureTextEntry={!show} autoCapitalize="none" value={pw2} onChangeText={setPw2} onFocus={() => setFocus("q")} onBlur={() => setFocus("")} /></View>}
            {!reg && <Pressable onPress={forgot} hitSlop={8} accessibilityRole="button"><Text style={s.link}>Lupa kata sandi?</Text></Pressable>}
            {!!err && <View style={s.msg}><Ionicons name="alert-circle" size={18} color={C.er} /><Text style={{ color: C.er, flex: 1 }} accessibilityRole="alert">{err}</Text></View>}
            {!!ok && <View style={[s.msg, { borderColor: C.ok + "88" }]}><Ionicons name="checkmark-circle" size={18} color={C.ok} /><Text style={{ color: C.ok, flex: 1 }}>{ok}</Text></View>}
            <GradBtn t={busy ? "Memproses…" : reg ? "Buat akun" : "Masuk"} icon={reg ? "person-add-outline" : "log-in-outline"} off={busy} onPress={submit} />
          </FadeIn>
          <FadeIn i={4}><Text style={s.foot}>Akun real: transaksi memakai uang sungguhan. Aplikasi ini alat bantu kendali dan pengaman, bukan nasihat keuangan, tanpa jaminan profit. Uji dulu di akun demo.</Text></FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
const s = StyleSheet.create({
  brand: { color: C.tx, fontSize: 38, textAlign: "center", ...brand, textShadowColor: C.hi + "AA", textShadowRadius: 16 }, tag: { color: C.tx, opacity: 0.85, textAlign: "center", marginTop: 2 },
  seg: { flexDirection: "row", padding: 5, borderRadius: 20 }, segB: { flex: 1, paddingVertical: 12, borderRadius: 16, alignItems: "center" }, segOn: { backgroundColor: C.p, shadowColor: C.hi, shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 }, segT: { color: C.mu, fontWeight: "900", fontSize: 15 },
  field: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#0A1F1DDD", borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  fieldOn: { borderColor: C.hi, shadowColor: C.hi, shadowOpacity: 0.8, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 7 },
  in: { flex: 1, color: C.tx, paddingVertical: 15, fontSize: 15 }, link: { color: C.cyan, fontWeight: "700", textAlign: "right" },
  msg: { flexDirection: "row", gap: 8, alignItems: "center", backgroundColor: "#3a1416cc", borderRadius: 14, padding: 12, borderWidth: 1, borderColor: C.er + "66" },
  foot: { color: C.mu, fontSize: 11.5, textAlign: "center", lineHeight: 17 },
});
