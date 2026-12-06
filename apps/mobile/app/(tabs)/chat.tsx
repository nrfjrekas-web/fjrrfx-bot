import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../src/theme";
import { Screen } from "../../src/components/Screen";
import { useAccount } from "../../src/lib/accounts";
import { useAiChat } from "../../src/lib/ai";

const IDEAS = ["Modal 200$ lot berapa yang aman?", "Bagaimana kondisi XAUUSD sekarang?", "Apakah risiko akun saya aman?"];
const clean = (t: string) => t.replace(/\*\*(.*?)\*\*/g, "$1").replace(/^\s*[*-]\s+/gm, "• ").replace(/`/g, "");

export default function Chat() {
  const { acc } = useAccount(), r = useRouter(), { key, msgs, busy, err, send } = useAiChat(acc);
  const [t, setT] = useState(""), ref = useRef<FlatList>(null);
  useEffect(() => { const x = setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 120); return () => clearTimeout(x); }, [msgs.length, busy]);
  const go = (text: string) => { const q = text.trim(); if (!q || busy || !acc || !key) return; setT(""); send(q); };
  return (
    <Screen>
      <View style={s.head}>
        <Pressable onPress={() => (r.canGoBack() ? r.back() : r.replace("/(tabs)"))} hitSlop={10} style={s.back} accessibilityRole="button" accessibilityLabel="Kembali"><Ionicons name="chevron-back" size={22} color={C.tx} /></Pressable>
        <View style={{ flex: 1 }}><Text style={s.h}>✨ Fjrr AI</Text><Text style={s.mu}>Asisten trading FjrrFX-BOT · data akun + XAUUSD</Text></View>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList ref={ref} data={msgs} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }} showsVerticalScrollIndicator={false}
          ListEmptyComponent={<View style={{ gap: 10, paddingTop: 10 }}>
            <Text style={s.mu}>{key === null ? "Kunci AI belum diatur di cloud. Lihat caranya di Profil > AI Gemini." : acc ? "Tanya apa saja soal akun dan XAUUSD kamu. Contoh:" : "Hubungkan EA di tab Hubungkan dulu agar Fjrr AI bisa membaca data akun."}</Text>
            {!!acc && !!key && IDEAS.map((q) => <Pressable key={q} onPress={() => go(q)} style={s.idea} accessibilityRole="button"><Text style={{ color: C.tx, fontWeight: "700" }}>{q}</Text></Pressable>)}
          </View>}
          renderItem={({ item: m }) => (
            <View style={[s.bub, m.role === "user" ? s.me : s.ai]}><Text style={{ color: m.role === "user" ? C.ink : C.tx, fontSize: 14.5, lineHeight: 21, fontWeight: m.role === "user" ? "700" : "400" }}>{clean(m.text)}</Text></View>
          )}
          ListFooterComponent={<View style={{ gap: 8 }}>
            {busy && <View style={[s.bub, s.ai, { flexDirection: "row", gap: 8, alignItems: "center" }]}><ActivityIndicator size="small" color={C.p} /><Text style={s.mu}>Fjrr AI sedang mengetik…</Text></View>}
            {!!err && <Text style={{ color: C.er, fontSize: 13 }} accessibilityRole="alert">{err}</Text>}
            {msgs.length > 0 && <Text style={s.fine}>Analisa AI bukan saran keuangan. Tetap gunakan manajemen risiko Anda.</Text>}
          </View>} />
        <View style={s.bar}>
          <TextInput style={s.in} value={t} onChangeText={setT} placeholder="Tanya Fjrr AI…" placeholderTextColor={C.mu} multiline maxLength={600} editable={!!acc && !!key} onSubmitEditing={() => go(t)} />
          <Pressable onPress={() => go(t)} disabled={busy || !t.trim() || !acc || !key} style={[s.send, (busy || !t.trim() || !acc || !key) && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel="Kirim"><Ionicons name="arrow-up" size={22} color={C.ink} /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  h: { color: C.tx, fontSize: 20, fontWeight: "900" }, mu: { color: C.mu, fontSize: 12.5 }, fine: { color: C.mu, fontSize: 11, fontStyle: "italic", textAlign: "center", marginTop: 4 },
  bub: { maxWidth: "86%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  me: { alignSelf: "flex-end", backgroundColor: C.p, borderBottomRightRadius: 6 }, ai: { alignSelf: "flex-start", backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderBottomLeftRadius: 6 },
  idea: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12 },
  bar: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
  in: { flex: 1, maxHeight: 110, backgroundColor: C.card, color: C.tx, borderRadius: 20, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.p, alignItems: "center", justifyContent: "center" },
});
