import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { glass } from "./ui";
import { useAccount } from "../lib/accounts";
import { Arah, useAiAnalysis } from "../lib/ai";

const COL: Record<Arah, string> = { BUY: C.ok, SELL: C.er, WAIT: C.wn };
const TREN: Record<Arah, string> = { BUY: "Tren Bullish", SELL: "Tren Bearish", WAIT: "Tunggu Konfirmasi" };
const px = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
const ago = (ms?: number, now = Date.now()) => { if (!ms) return ""; const m = Math.max(0, Math.floor((now - ms) / 60000)); return m < 1 ? "Update baru saja" : m < 60 ? `Update ${m} menit lalu` : m < 1440 ? `Update ${Math.floor(m / 60)} jam lalu` : `Update ${Math.floor(m / 1440)} hari lalu`; };

export function AiCard() {
  const { acc } = useAccount(), r = useRouter(), { key, data, busy, err, refresh } = useAiAnalysis(acc);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const col = data ? COL[data.arah] : C.mu;
  return (
    <View style={[glass, s.card, { borderColor: col + "88", shadowColor: col }]}>
      <View style={s.rowB}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>✨ AI Analisa XAUUSD</Text>
          <Text style={s.mu}>{busy ? "Memperbarui analisa…" : ago(data?.updatedAt, now) || "Belum ada analisa"}</Text>
        </View>
        <Pressable onPress={refresh} disabled={busy || !key} hitSlop={10} accessibilityRole="button" accessibilityLabel="Perbarui analisa AI" style={s.rf}>
          {busy ? <ActivityIndicator size="small" color={C.p} /> : <Ionicons name="refresh" size={18} color={C.tx} />}
        </Pressable>
      </View>

      {data ? (
        <>
          <View style={[s.badge, { backgroundColor: col + "26", borderColor: col + "88" }]}><Text style={{ color: col, fontWeight: "900", fontSize: 13 }}>{data.arah} - {TREN[data.arah]}</Text></View>
          <View style={{ gap: 5 }}>
            <View style={s.rowB}><Text style={s.mu}>Kepercayaan</Text><Text style={[s.tx, { color: col }]}>{data.kepercayaan}%</Text></View>
            <View style={s.track}><View style={[s.fill, { width: `${Math.max(data.kepercayaan, 2)}%`, backgroundColor: col }]} /></View>
          </View>
          <Text style={s.body}>{data.analisa} <Text style={{ color: C.mu }}>Risiko: {data.risiko}.</Text></Text>
          <View style={s.row}>
            {([["Entry", data.entry, C.tx], ["Target", data.target, C.ok], ["Stop Loss", data.stop_loss, C.er]] as const).map(([k, v, c]) => (
              <View key={k} style={s.box}><Text style={s.mu}>{k}</Text><Text style={[s.val, { color: c }]}>{px(v)}</Text></View>
            ))}
          </View>
        </>
      ) : (
        <Text style={s.body}>{key === null ? "Kunci AI belum diatur di cloud. Lihat caranya di Profil > AI Gemini." : data === undefined || busy ? "Memuat analisa…" : "Belum ada analisa. Ketuk ikon segarkan di kanan atas kartu."}</Text>
      )}
      {!!err && <Text style={{ color: C.er, fontSize: 12.5 }} accessibilityRole="alert">{err}</Text>}
      <Text style={s.fine}>Analisa AI bukan saran keuangan. Tetap gunakan manajemen risiko Anda.</Text>
      <Pressable onPress={() => r.push(key === null ? "/(tabs)/profile" : "/(tabs)/chat")} style={s.cta} accessibilityRole="button"><Ionicons name="chatbubble-ellipses" size={17} color={C.ink} /><Text style={s.ctaT}>{key === null ? "Atur Kunci AI" : "Tanya AI"}</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 14, gap: 11 }, row: { flexDirection: "row", gap: 8 }, rowB: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { color: C.tx, fontWeight: "900", fontSize: 16 }, mu: { color: C.mu, fontSize: 12 }, tx: { color: C.tx, fontWeight: "900", fontSize: 14 },
  rf: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.raise, alignItems: "center", justifyContent: "center" },
  badge: { alignSelf: "flex-start", borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 },
  track: { height: 8, borderRadius: 6, backgroundColor: C.bg, overflow: "hidden" }, fill: { height: 8, borderRadius: 6 },
  body: { color: C.tx, fontSize: 13.5, lineHeight: 20 },
  box: { flex: 1, backgroundColor: C.bg, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 10, gap: 2 }, val: { fontWeight: "900", fontSize: 15, fontVariant: ["tabular-nums"] },
  fine: { color: C.mu, fontSize: 11, fontStyle: "italic" },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.p, borderRadius: 14, paddingVertical: 12 }, ctaT: { color: C.ink, fontWeight: "900", fontSize: 14.5 },
});
