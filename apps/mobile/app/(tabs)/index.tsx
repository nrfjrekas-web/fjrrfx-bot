import { Alert, Image, ScrollView, Text, View, StyleSheet, Pressable } from "react-native";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { C, brand, money, signed } from "../../src/theme";
import { EquityChart } from "../../src/components/EquityChart";
import { CountUp, FadeIn, Pulse } from "../../src/components/anim";
import { GradientCard } from "../../src/components/GradientCard";
import { CandleArt } from "../../src/components/CandleArt";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { Screen } from "../../src/components/Screen";
import { PromoBanner } from "../../src/components/PromoBanner";
import { HeaderActions } from "../../src/components/HeaderActions";
import { AiCard } from "../../src/components/AiCard";
import { EaHelpModal } from "../../src/components/EaHelp";
import { GradBtn, Ico, glass } from "../../src/components/ui";
import { useAccount } from "../../src/lib/accounts";
import { errMsg } from "../../src/lib/errors";

const LABEL: Record<string, string> = { stopped: "Pengaman mati", armed: "Pengaman aktif", paused: "Dijeda", risk_stopped: "Berhenti: batas rugi" };
const ERR: Record<string, string> = { RISK_LOCKED_TODAY: "terkunci sampai 00:00", NOT_ARMED: "EA belum aktif", CLOSE_INCOMPLETE: "sebagian posisi gagal ditutup", UNSUPPORTED: "perintah tidak dikenal" };
const COLOR: Record<string, string> = { armed: C.ok, paused: C.wn, risk_stopped: C.er };

const Head = () => (
  <View style={s.head}>
    <Image source={require("../../assets/logo.png")} style={{ width: 58, height: 58 }} accessibilityLabel="Logo" />
    <View style={{ flex: 1 }}>
      <Text style={s.brand}>FjrrFX<Text style={{ color: C.hi }}>-BOT</Text></Text>
      <Text style={s.tag} numberOfLines={2}>Trading Forex Otomatis, Dikontrol Dari HP</Text>
    </View>
    <HeaderActions />
  </View>
);

export default function Dashboard() {
  const { consent, acc, cmds, eq, pending, send } = useAccount();
  const [now, setNow] = useState(Date.now()), [msg, setMsg] = useState(""), [open, setOpen] = useState(false), [help, setHelp] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  if (acc === undefined || consent === undefined) return <Screen banner><View style={{ padding: 16 }}><Head /><Text style={[s.mu, { marginTop: 20 }]}>Memuat…</Text></View></Screen>;
  if (!consent || !acc) return <Screen banner><View style={{ padding: 16 }}><Head /><Text style={[s.mu, { marginTop: 20 }]}>{!consent ? "Setujui pernyataan risiko di tab Hubungkan." : "Hubungkan EA MetaTrader 5 Anda di tab Hubungkan."}</Text></View></Screen>;

  const offline = now - (acc.lastHeartbeatAt?.toMillis() ?? 0) > 30000, st = acc.state, col = offline ? C.er : COLOR[st] ?? C.mu;
  const loss = Math.max(0, acc.dayStartEquity - acc.equity), lim = (acc.dayStartEquity * acc.risk.maxDailyLossPct) / 100;
  const dd = acc.peakEquity ? ((acc.peakEquity - acc.equity) / acc.peakEquity) * 100 : 0;
  const hb = acc.lastHeartbeatAt?.toMillis(), lastSeen = hb ? new Date(hb).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const lock = (ok: boolean) => !ok || pending || offline;
  const run = (type: string, payload?: object) => { setMsg(""); return send(type, payload).catch((e) => setMsg(errMsg(e))); };
  const closeAll = () => Alert.alert("Tutup semua posisi di akun real?", `${acc.positions.length} posisi akan ditutup pada harga pasar saat ini dan EA dinonaktifkan. Ini memakai uang sungguhan dan tidak bisa dibatalkan.`, [{ text: "Batal", style: "cancel" }, { text: "Ya, tutup semua", style: "destructive", onPress: () => run("CLOSE_ALL") }]);
  const pct = lim ? Math.min(100, (loss / lim) * 100) : 0, bar = pct > 70 ? C.er : pct > 40 ? C.wn : C.ok;

  return (
    <Screen banner>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} showsVerticalScrollIndicator={false}>
        <FadeIn i={0}><Head /></FadeIn>
        <FadeIn i={0}><View style={{ alignItems: "flex-end" }}><View style={[s.pill, { borderColor: col + "99", shadowColor: col }]}><Pulse color={col} active={st === "armed" && !offline} size={20} /><Text style={[s.pillT, { color: col }]}>{offline ? "EA offline" : LABEL[st] ?? st}</Text></View></View></FadeIn>
        <FadeIn i={1}><AccountSwitcher /></FadeIn>
        <FadeIn i={1}><PromoBanner place="dashboard" /></FadeIn>
        {!!msg && <FadeIn><View style={[s.note, { borderColor: C.er + "88" }]}><Ionicons name="alert-circle" size={22} color={C.er} /><Text style={[s.noteT, { color: C.er }]} accessibilityRole="alert">{msg}</Text></View></FadeIn>}
        {offline && (
          <FadeIn><View style={[s.note, s.noteOff]}>
            <Ionicons name="cloud-offline" size={28} color={C.er} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.offT}>EA Offline - cek VPS/MT5 Kamu</Text>
              {!!lastSeen && <Text style={s.offS}>Terakhir aktif {lastSeen}</Text>}
              <Pressable onPress={() => setHelp(true)} style={s.help} accessibilityRole="button"><Ionicons name="construct-outline" size={15} color={C.ink} /><Text style={s.helpT}>Cara perbaiki</Text></Pressable>
            </View>
          </View></FadeIn>
        )}
        {!offline && (pending || st === "risk_stopped") && (
          <FadeIn><View style={s.note}><Ionicons name="warning" size={26} color={C.wn} /><Text style={s.noteT}>{pending ? "Menunggu konfirmasi EA…" : "Batas rugi harian tercapai. EA terkunci sampai pukul 00:00, lalu bisa diaktifkan lagi."}</Text></View></FadeIn>
        )}
        <FadeIn i={2}><AiCard /></FadeIn>
        <FadeIn i={2}>
          <GradientCard style={{ borderColor: C.hi + "66", shadowColor: C.hi, shadowOpacity: 0.55, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 10 }}>
            <CandleArt opacity={0.5} />
            <View style={{ padding: 18 }}>
              <View style={s.rowC}><Ico name="stats-chart" color={C.cyan} size={16} /><Text style={s.mu}>Equity · akun {acc.login}</Text></View>
              <CountUp value={acc.equity} format={money} style={s.big} />
              <Text style={{ color: acc.floating >= 0 ? C.ok : C.er, fontWeight: "800", fontSize: 16, fontVariant: ["tabular-nums"] }}>{acc.floating >= 0 ? "▲" : "▼"} {signed(acc.floating)} floating</Text>
              <View style={{ marginTop: 10 }}><EquityChart data={eq} /></View>
            </View>
          </GradientCard>
        </FadeIn>
        <FadeIn i={3}>
          <View style={s.stats}>
            {([["Saldo", money(acc.balance), "wallet-outline"], ["Drawdown", money(dd) + "%", "pie-chart-outline"], ["Posisi", String(acc.positions.length), "cube-outline"]] as const).map(([k, v, i]) => (
              <View key={k} style={[s.stat, glass]}><Ico name={i} color={C.hi} size={17} /><Text style={s.mu}>{k}</Text><Text style={s.val}>{v}</Text></View>
            ))}
          </View>
        </FadeIn>
        <FadeIn i={4}>
          <View style={[s.card, glass]}>
            <View style={s.rowB}><View style={s.rowC}><Ico name="stats-chart" color={C.hi} size={16} /><Text style={s.tx}>Rugi hari ini</Text></View><Text style={[s.mu, { color: pct > 70 ? C.er : C.mu }]}>{money(loss)} / {money(lim)} ({acc.risk.maxDailyLossPct}%)</Text></View>
            <View style={s.track}><View style={[s.fill, { width: `${Math.max(pct, 2)}%`, backgroundColor: bar, shadowColor: bar }]} /></View>
            <Text style={s.mu}>Reset otomatis tiap pukul 00:00</Text>
          </View>
        </FadeIn>
        <FadeIn i={5}>
          <View style={[s.deck, glass, { borderRadius: 26 }]}>
            <GradBtn t="Aktifkan EA" icon="play" off={lock(["stopped", "risk_stopped"].includes(st))} onPress={() => run("START")} />
            <View style={s.row}>
              <GradBtn row t="Nonaktifkan" icon="pause" tone="ghost" off={lock(["armed", "paused"].includes(st))} onPress={() => run("STOP")} />
              <GradBtn row t="Tutup semua" icon="square" tone="danger" off={lock(acc.positions.length > 0)} onPress={closeAll} />
            </View>
            <View style={s.row}>
              <GradBtn row t="Jeda 1 jam" icon="time-outline" tone="ghost" off={lock(st === "armed")} onPress={() => run("PAUSE", { h: 1 })} />
              <GradBtn row t="Jeda 4 jam" icon="time-outline" tone="ghost" off={lock(st === "armed")} onPress={() => run("PAUSE", { h: 4 })} />
            </View>
          </View>
        </FadeIn>
        <FadeIn i={6}>
          <View style={[s.card, glass]}>
            <Pressable onPress={() => setOpen(!open)} style={s.rowB} accessibilityRole="button">
              <View style={s.rowC}><Ico name="checkmark-circle" color={C.ok} size={20} /><View><Text style={s.tx}>Posisi terbuka ({acc.positions.length})</Text>{!acc.positions.length && <Text style={s.mu}>Tidak ada posisi terbuka di akun ini.</Text>}</View></View>
              <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={C.mu} />
            </Pressable>
            {open && acc.positions.map((p) => (
              <View key={p.t} style={s.li}><View style={s.rowC}><View style={[s.tag2, { backgroundColor: (p.k === "BUY" ? C.ok : C.er) + "26" }]}><Text style={{ color: p.k === "BUY" ? C.ok : C.er, fontWeight: "800", fontSize: 11 }}>{p.k}</Text></View><Text style={s.tx}>{p.y} · {p.v}</Text></View><Text style={{ color: p.pl >= 0 ? C.ok : C.er, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{signed(p.pl)}</Text></View>
            ))}
          </View>
        </FadeIn>
        <FadeIn i={7}>
          <View style={[s.card, glass]}>
            <Text style={[s.tx, { marginBottom: 4 }]}>Perintah terakhir</Text>
            {cmds.length ? cmds.slice(0, 4).map((c) => (
              <View key={c.id} style={s.li}><Text style={s.tx}>{c.type}</Text><Text style={{ color: c.status === "failed" ? C.er : c.status === "done" ? C.ok : C.wn, fontWeight: "700" }}>{c.status}{c.errorCode ? ` · ${ERR[c.errorCode] ?? c.errorCode}` : ""}</Text></View>
            )) : <Text style={s.mu}>Belum ada perintah.</Text>}
          </View>
        </FadeIn>
      </ScrollView>
      <EaHelpModal visible={help} onClose={() => setHelp(false)} />
    </Screen>
  );
}

const s = StyleSheet.create({
  mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx, fontWeight: "800", fontSize: 15 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 }, brand: { color: C.tx, fontSize: 28, ...brand, textShadowColor: C.hi + "AA", textShadowRadius: 12 }, tag: { color: C.tx, fontSize: 11.5, opacity: 0.85, marginTop: 1 },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: 99, paddingVertical: 5, paddingLeft: 6, paddingRight: 12, backgroundColor: "#111830", shadowOpacity: 0.8, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 7 }, pillT: { fontWeight: "900", fontSize: 12 },
  row: { flexDirection: "row", gap: 10 }, rowB: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }, rowC: { flexDirection: "row", alignItems: "center", gap: 8 },
  note: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#33290fE6", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: "#7a5f1f" }, noteT: { color: C.wn, fontSize: 13, flex: 1, lineHeight: 18 },
  big: { color: C.tx, fontSize: 48, fontWeight: "900", fontVariant: ["tabular-nums"], letterSpacing: -1, textShadowColor: C.hi + "88", textShadowRadius: 14 },
  stats: { flexDirection: "row", gap: 10 }, stat: { flex: 1, padding: 12, gap: 3 }, val: { color: C.tx, fontSize: 17, fontWeight: "900", fontVariant: ["tabular-nums"] },
  card: { padding: 14, gap: 8 }, track: { height: 10, borderRadius: 8, backgroundColor: "#1A2338", overflow: "hidden", borderWidth: 1, borderColor: C.line }, fill: { height: 10, borderRadius: 8, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  deck: { padding: 12, gap: 10 },
  li: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line }, tag2: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  noteOff: { backgroundColor: "#3a1416F2", borderColor: C.er + "99" }, offT: { color: C.er, fontWeight: "900", fontSize: 16 }, offS: { color: C.mu, fontSize: 12 },
  help: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.hi, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, marginTop: 2 }, helpT: { color: C.ink, fontWeight: "900", fontSize: 13 },
});
