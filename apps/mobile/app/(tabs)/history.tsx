import { useMemo, useState } from "react";
import { FlatList, Share, Text, View, StyleSheet } from "react-native";
import Svg, { Line, Rect } from "react-native-svg";
import { C, money, signed } from "../../src/theme";
import { Screen } from "../../src/components/Screen";
import { PromoBanner } from "../../src/components/PromoBanner";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { Dropdown, GradBtn, Ico, glass } from "../../src/components/ui";
import { accName, useAccount } from "../../src/lib/accounts";

type P = "today" | "7d" | "30d" | "all";
const day = (t: number) => new Date(t * 1000).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });

export default function Laporan() {
  const { acc } = useAccount();
  const [p, setP] = useState<P>("7d"), [sym, setSym] = useState("all"), [side, setSide] = useState<"all" | "BUY" | "SELL">("all"), [res, setRes] = useState<"all" | "profit" | "loss">("all");
  const all = acc?.history ?? [];
  const syms = useMemo(() => ["all", ...Array.from(new Set(all.map((x) => x.y)))], [all]);
  const L = useMemo(() => {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const from = p === "today" ? d0.getTime() : p === "7d" ? Date.now() - 7 * 864e5 : p === "30d" ? Date.now() - 30 * 864e5 : 0;
    return all.filter((x) => x.at * 1000 >= from && (sym === "all" || x.y === sym) && (side === "all" || x.k === side) && (res === "all" || (res === "profit" ? x.pl > 0 : x.pl < 0))).sort((a, b) => b.at - a.at);
  }, [all, p, sym, side, res]);

  const net = L.reduce((a, x) => a + x.pl, 0), wins = L.filter((x) => x.pl > 0), loses = L.filter((x) => x.pl < 0);
  const gp = wins.reduce((a, x) => a + x.pl, 0), gl = Math.abs(loses.reduce((a, x) => a + x.pl, 0));
  const rate = L.length ? (wins.length / L.length) * 100 : 0, pf = gl ? gp / gl : gp ? Infinity : 0;
  const byDay = useMemo(() => { const m = new Map<string, { t: number; v: number }>(); [...L].reverse().forEach((x) => { const k = day(x.at), o = m.get(k); m.set(k, { t: x.at, v: (o?.v ?? 0) + x.pl }); }); return [...m.entries()].slice(-14); }, [L]);
  const mx = Math.max(1e-9, ...byDay.map(([, d]) => Math.abs(d.v)));
  const share = () => Share.share({ title: "Laporan FjrrFX-BOT", message: "waktu,pair,arah,lot,harga_tutup,pnl\n" + L.map((x) => [new Date(x.at * 1000).toISOString(), x.y, x.k, x.v, x.c, x.pl.toFixed(2)].join(",")).join("\n") }).catch(() => {});
  const stat = (k: string, v: string, c = C.tx) => <View style={[s.stat, glass]}><Text style={s.mu}>{k}</Text><Text style={[s.val, { color: c }]}>{v}</Text></View>;

  return (
    <Screen>
      <FlatList data={L} keyExtractor={(x) => x.t} contentContainerStyle={{ padding: 16, paddingBottom: 30 }} showsVerticalScrollIndicator={false}
        ListHeaderComponent={<View style={{ gap: 12, marginBottom: 12 }}>
          <Text style={s.h}>Laporan{acc ? ` · ${accName(acc)}` : ""}</Text>
          <AccountSwitcher />
          <View style={s.fr}>
            <Dropdown<P> label="Periode" value={p} onChange={setP} options={[["today", "Hari ini"], ["7d", "7 hari terakhir"], ["30d", "30 hari terakhir"], ["all", "Semua data"]]} />
            <Dropdown<string> label="Pair" value={sym} onChange={setSym} options={syms.map((x) => [x, x === "all" ? "Semua pair" : x] as [string, string])} />
          </View>
          <View style={s.fr}>
            <Dropdown<"all" | "BUY" | "SELL"> label="Arah" value={side} onChange={setSide} options={[["all", "Semua arah"], ["BUY", "BUY"], ["SELL", "SELL"]]} />
            <Dropdown<"all" | "profit" | "loss"> label="Hasil" value={res} onChange={setRes} options={[["all", "Semua hasil"], ["profit", "Profit"], ["loss", "Loss"]]} />
          </View>
          <View style={[s.hero, glass, { borderColor: (net >= 0 ? C.ok : C.er) + "88" }]}>
            <View style={s.rowC}><Ico name={net >= 0 ? "trending-up" : "trending-down"} color={net >= 0 ? C.ok : C.er} size={18} /><Text style={s.mu}>Hasil bersih periode ini</Text></View>
            <Text style={[s.big, { color: net >= 0 ? C.ok : C.er }]}>{signed(net)}</Text>
          </View>
          <View style={s.grid}>
            {stat("Transaksi", String(L.length))}
            {stat("Win rate", `${rate.toFixed(0)}%`, rate >= 50 ? C.ok : C.wn)}
            {stat("Profit factor", pf === Infinity ? "∞" : pf.toFixed(2))}
            {stat("Terbaik", L.length ? signed(Math.max(...L.map((x) => x.pl))) : "-", C.ok)}
            {stat("Terburuk", L.length ? signed(Math.min(...L.map((x) => x.pl))) : "-", C.er)}
            {stat("Rata-rata", L.length ? signed(net / L.length) : "-")}
          </View>
          {byDay.length > 0 && (
            <View style={[s.card, glass]}>
              <Text style={s.tx}>Hasil per hari</Text>
              <Svg width="100%" height={86} viewBox={`0 0 ${Math.max(byDay.length * 22, 120)} 80`} preserveAspectRatio="none">
                <Line x1="0" y1="40" x2={byDay.length * 22} y2="40" stroke={C.line} strokeWidth={1} />
                {byDay.map(([k, d], i) => { const h = (Math.abs(d.v) / mx) * 34; return <Rect key={k} x={i * 22 + 4} y={d.v >= 0 ? 40 - h : 40} width={14} height={Math.max(h, 1.5)} rx={3} fill={d.v >= 0 ? C.ok : C.er} />; })}
              </Svg>
              <View style={s.rowB}><Text style={s.mu}>{byDay[0][0]}</Text><Text style={s.mu}>{byDay[byDay.length - 1][0]}</Text></View>
            </View>
          )}
          <GradBtn t="Bagikan laporan (CSV)" icon="share-social-outline" tone="ghost" off={!L.length} onPress={share} />
          <PromoBanner place="laporan" />
          <Text style={s.mu}>Data dari EA: 30 hari terakhir, maksimal 100 transaksi tertutup.</Text>
          <Text style={[s.tx, { marginTop: 4 }]}>Transaksi ({L.length})</Text>
        </View>}
        ListEmptyComponent={<Text style={s.mu}>{!acc ? "Hubungkan EA dulu di tab Hubungkan." : all.length ? "Tidak ada transaksi untuk filter ini." : "Belum ada transaksi tertutup. Data muncul setelah EA mengirim riwayat."}</Text>}
        renderItem={({ item: x }) => (
          <View style={s.li}>
            <View style={s.rowC}><View style={[s.tag, { backgroundColor: (x.k === "BUY" ? C.ok : C.er) + "26" }]}><Text style={{ color: x.k === "BUY" ? C.ok : C.er, fontWeight: "800", fontSize: 11 }}>{x.k}</Text></View>
              <View><Text style={s.tx}>{x.y} · {x.v}</Text><Text style={s.mu}>{new Date(x.at * 1000).toLocaleString("id-ID")} · tutup {x.c}</Text></View></View>
            <Text style={{ color: x.pl >= 0 ? C.ok : C.er, fontWeight: "900", fontVariant: ["tabular-nums"] }}>{signed(x.pl)}</Text>
          </View>
        )} />
    </Screen>
  );
}
const s = StyleSheet.create({
  h: { color: C.tx, fontSize: 24, fontWeight: "900" }, mu: { color: C.mu, fontSize: 12.5 }, tx: { color: C.tx, fontWeight: "800", fontSize: 15 },
  fr: { flexDirection: "row", gap: 10 }, hero: { padding: 16, gap: 4 }, big: { fontSize: 40, fontWeight: "900", fontVariant: ["tabular-nums"], letterSpacing: -1 }, rowC: { flexDirection: "row", alignItems: "center", gap: 8 }, rowB: { flexDirection: "row", justifyContent: "space-between" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, stat: { width: "31.5%", flexGrow: 1, padding: 12, gap: 2 }, val: { fontSize: 16, fontWeight: "900", fontVariant: ["tabular-nums"] },
  card: { padding: 14, gap: 8 }, tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  li: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 11, borderTopWidth: 1, borderTopColor: C.line },
});
