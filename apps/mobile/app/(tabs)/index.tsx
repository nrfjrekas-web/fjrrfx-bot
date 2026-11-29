import { Alert, Image, ScrollView, Text, View, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { C, brand, money, signed } from "../../src/theme";
import { EquityChart } from "../../src/components/EquityChart";
import { CountUp, FadeIn, PressScale, Pulse } from "../../src/components/anim";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { GradientCard } from "../../src/components/GradientCard";
import { useAccount } from "../../src/lib/useAccount";
import { errMsg } from "../../src/lib/errors";

const LABEL: Record<string, string> = {
  stopped: "Pengaman mati",
  armed: "Pengaman aktif",
  paused: "Dijeda",
  risk_stopped: "Berhenti: batas rugi",
};
const COLOR: Record<string, string> = { armed: C.ok, paused: C.wn, risk_stopped: C.er };

function Btn({
  t,
  onPress,
  off,
  kind = "main",
  row,
}: {
  t: string;
  onPress: () => void;
  off?: boolean;
  kind?: "main" | "ghost" | "danger";
  row?: boolean;
}) {
  const st: StyleProp<ViewStyle> = [
    s.btn,
    kind === "ghost" && { backgroundColor: C.raise },
    kind === "danger" && { backgroundColor: "#B4313D" },
    off && { opacity: 0.35 },
  ];
  return (
    <PressScale flex={row} disabled={off} onPress={onPress} accessibilityRole="button" style={st}>
      <Text style={[s.btnT, kind === "ghost" && { color: C.tx }, kind === "danger" && { color: "#fff" }]}>{t}</Text>
    </PressScale>
  );
}

const Banner = () => (
  <View style={s.banner}>
    <Text style={s.bannerT}>AKUN REAL — TRANSAKSI MEMAKAI UANG SUNGGUHAN</Text>
  </View>
);

const Head = ({ right }: { right?: React.ReactNode }) => (
  <View style={s.rowB}>
    <View style={s.rowB}>
      <Image source={require("../../assets/logo.png")} style={{ width: 42, height: 42 }} accessibilityLabel="Logo" />
      <Text style={s.brand}>
        FjrrFX<Text style={{ color: C.hi }}>-BOT</Text>
      </Text>
    </View>
    {right}
  </View>
);

export default function Dashboard() {
  const { consent, acc, cmds, eq, pending, send } = useAccount();
  const [now, setNow] = useState(() => Date.now());
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  if (acc === undefined || consent === undefined) {
    return (
      <SafeAreaView style={s.page}>
        <Banner />
        <View style={{ padding: 16 }}>
          <Head />
          <Text style={[s.mu, { marginTop: 20 }]}>Memuat…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!consent || !acc) {
    return (
      <SafeAreaView style={s.page}>
        <Banner />
        <View style={{ padding: 16 }}>
          <Head />
          <Text style={[s.mu, { marginTop: 20 }]}>
            {!consent ? "Setujui pernyataan risiko di tab Hubungkan." : "Hubungkan EA MetaTrader 5 Anda di tab Hubungkan."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const positions = Array.isArray(acc.positions) ? acc.positions : [];
  const maxDailyLossPct = acc.risk?.maxDailyLossPct ?? 0;
  const dayStartEquity = acc.dayStartEquity ?? 0;
  const equity = acc.equity ?? 0;
  const balance = acc.balance ?? 0;
  const floating = acc.floating ?? 0;
  const peakEquity = acc.peakEquity ?? 0;

  const offline = now - (acc.lastHeartbeatAt?.toMillis?.() ?? 0) > 30000;
  const st = acc.state ?? "stopped";
  const col = offline ? C.er : COLOR[st] ?? C.mu;
  const loss = Math.max(0, dayStartEquity - equity);
  const lim = (dayStartEquity * maxDailyLossPct) / 100;
  const dd = peakEquity ? ((peakEquity - equity) / peakEquity) * 100 : 0;
  const lock = (ok: boolean) => !ok || pending || offline;
  const run = (type: string, payload?: object) => {
    setMsg("");
    return send(type, payload).catch((e) => setMsg(errMsg(e)));
  };
  const closeAll = () =>
    Alert.alert(
      "Tutup semua posisi di akun real?",
      `${positions.length} posisi akan ditutup pada harga pasar saat ini dan EA dinonaktifkan. Ini memakai uang sungguhan dan tidak bisa dibatalkan.`,
      [
        { text: "Batal", style: "cancel" },
        { text: "Ya, tutup semua", style: "destructive", onPress: () => run("CLOSE_ALL") },
      ]
    );
  const pct = lim ? Math.min(100, (loss / lim) * 100) : 0;

  return (
    <SafeAreaView style={s.page}>
      <Banner />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <FadeIn i={0}>
          <Head
            right={
              <View style={[s.pill, { borderColor: col + "66" }]}>
                <Pulse color={col} active={st === "armed" && !offline} size={20} />
                <Text style={[s.statT, { color: col }]}>{offline ? "EA offline" : LABEL[st] ?? st}</Text>
              </View>
            }
          />
        </FadeIn>
        <FadeIn i={0}>
          <AccountSwitcher />
        </FadeIn>
        {!!msg && (
          <FadeIn>
            <View style={[s.note, { backgroundColor: "#3a1416", borderColor: "#6b2227" }]}>
              <Text style={[s.noteT, { color: C.er }]} accessibilityRole="alert">
                {msg}
              </Text>
            </View>
          </FadeIn>
        )}
        {(offline || pending || st === "risk_stopped") && (
          <FadeIn>
            <View style={s.note}>
              <Text style={s.noteT}>
                {offline
                  ? "EA tidak mengirim sinyal lebih dari 30 detik. Data di bawah bisa usang. Batas risiko tetap dijaga EA bila MT5 menyala; tutup posisi langsung di MT5 bila perlu."
                  : pending
                  ? "Menunggu konfirmasi EA…"
                  : "Batas rugi harian tercapai. EA terkunci sampai besok."}
              </Text>
            </View>
          </FadeIn>
        )}
        <FadeIn i={1}>
          <GradientCard>
            <View style={{ padding: 18 }}>
              <Text style={s.mu}>Equity · akun {acc.login}</Text>
              <CountUp value={equity} format={money} style={s.big} />
              <Text style={{ color: floating >= 0 ? C.ok : C.er, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
                {floating >= 0 ? "▲" : "▼"} {signed(floating)} floating
              </Text>
              <View style={{ marginTop: 12 }}>
                <EquityChart data={eq} />
              </View>
            </View>
          </GradientCard>
        </FadeIn>
        <FadeIn i={2}>
          <View style={s.stats}>
            {[
              ["Saldo", money(balance)],
              ["Drawdown", money(dd) + "%"],
              ["Posisi", String(positions.length)],
            ].map(([k, v]) => (
              <View key={k} style={s.stat}>
                <Text style={s.mu}>{k}</Text>
                <Text style={s.val}>{v}</Text>
              </View>
            ))}
          </View>
        </FadeIn>
        <FadeIn i={3}>
          <View style={s.card}>
            <View style={s.rowB}>
              <Text style={s.mu}>Rugi hari ini</Text>
              <Text style={[s.mu, { color: pct > 70 ? C.er : C.mu }]}>
                {money(loss)} / {money(lim)} ({maxDailyLossPct}%)
              </Text>
            </View>
            <View style={s.track}>
              <View style={[s.fill, { width: `${pct}%`, backgroundColor: pct > 70 ? C.er : pct > 40 ? C.wn : C.ok }]} />
            </View>
          </View>
        </FadeIn>
        <FadeIn i={4}>
          <View style={s.deck}>
            <Btn t="Aktifkan EA" off={lock(["stopped", "risk_stopped"].includes(st))} onPress={() => run("START")} />
            <View style={s.row}>
              <Btn row t="Nonaktifkan" kind="ghost" off={lock(["armed", "paused"].includes(st))} onPress={() => run("STOP")} />
              <Btn row t="Tutup semua" kind="danger" off={lock(positions.length > 0)} onPress={closeAll} />
            </View>
            <View style={s.row}>
              <Btn row t="Jeda 1 jam" kind="ghost" off={lock(st === "armed")} onPress={() => run("PAUSE", { h: 1 })} />
              <Btn row t="Jeda 4 jam" kind="ghost" off={lock(st === "armed")} onPress={() => run("PAUSE", { h: 4 })} />
            </View>
          </View>
        </FadeIn>
        <FadeIn i={5} style={{ gap: 6 }}>
          <Text style={s.h}>Posisi terbuka ({positions.length})</Text>
          {positions.length ? (
            positions.map((p) => (
              <View key={p.t} style={s.li}>
                <View style={s.rowB}>
                  <View style={[s.tag, { backgroundColor: (p.k === "BUY" ? C.ok : C.er) + "26" }]}>
                    <Text style={{ color: p.k === "BUY" ? C.ok : C.er, fontWeight: "800", fontSize: 11 }}>{p.k}</Text>
                  </View>
                  <Text style={s.tx}>
                    {p.y} · {p.v}
                  </Text>
                </View>
                <Text style={{ color: p.pl >= 0 ? C.ok : C.er, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
                  {signed(p.pl)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={s.mu}>Tidak ada posisi terbuka di akun ini.</Text>
          )}
        </FadeIn>
        <FadeIn i={6} style={{ gap: 6 }}>
          <Text style={s.h}>Perintah terakhir</Text>
          {cmds.length ? (
            cmds.slice(0, 4).map((c) => (
              <View key={c.id} style={s.li}>
                <Text style={s.tx}>{c.type}</Text>
                <Text style={{ color: c.status === "failed" ? C.er : c.status === "done" ? C.ok : C.wn }}>
                  {c.status}
                  {c.errorCode ? ` · ${c.errorCode}` : ""}
                </Text>
              </View>
            ))
          ) : (
            <Text style={s.mu}>Belum ada perintah.</Text>
          )}
        </FadeIn>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  mu: { color: C.mu, fontSize: 13 },
  tx: { color: C.tx, fontWeight: "600" },
  h: { color: C.tx, fontWeight: "800", fontSize: 16, marginTop: 4 },
  banner: { backgroundColor: "#3a1416", paddingVertical: 6 },
  bannerT: { color: C.er, textAlign: "center", fontSize: 12, fontWeight: "700", letterSpacing: 0.4 },
  row: { flexDirection: "row", gap: 10 },
  rowB: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  brand: { color: C.tx, fontSize: 22, ...brand },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 99,
    paddingVertical: 4,
    paddingLeft: 6,
    paddingRight: 12,
    backgroundColor: C.card,
  },
  statT: { fontWeight: "800", fontSize: 12 },
  note: { backgroundColor: "#33290f", borderRadius: 14, padding: 12, borderWidth: 1, borderColor: "#5c4a1a" },
  noteT: { color: C.wn, fontSize: 13 },
  big: { color: C.tx, fontSize: 42, fontWeight: "900", fontVariant: ["tabular-nums"], letterSpacing: -1 },
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line },
  val: { color: C.tx, fontSize: 16, fontWeight: "800", fontVariant: ["tabular-nums"], marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line },
  track: { height: 8, borderRadius: 8, backgroundColor: C.raise, marginTop: 8, overflow: "hidden" },
  fill: { height: 8, borderRadius: 8 },
  deck: { backgroundColor: C.card, borderRadius: 24, padding: 12, gap: 10, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.p, borderRadius: 16, paddingVertical: 16, alignItems: "center" },
  btnT: { color: C.ink, fontWeight: "900", letterSpacing: 0.3, textAlign: "center" },
  li: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
  tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
});
