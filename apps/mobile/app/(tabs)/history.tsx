import { FlatList, Text, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AccountSwitcher } from "../../src/components/AccountSwitcher";
import { C, money, signed } from "../../src/theme";
import { useAccount } from "../../src/lib/useAccount";

export default function History() {
  const { acc } = useAccount();
  const h = acc?.history ?? [], total = h.reduce((a, x) => a + x.pl, 0);
  return (
    <SafeAreaView style={s.page}>
      <View style={{ padding: 16 }}>
        <AccountSwitcher />
        <Text style={s.h}>Riwayat transaksi</Text>
        <Text style={s.mu}>Posisi yang sudah ditutup, 7 hari terakhir (maks 30). Diperbarui tiap sekitar 30 detik.</Text>
        {h.length > 0 && <Text style={[s.sum, { color: total >= 0 ? C.ok : C.er }]}>{signed(total)} total</Text>}
      </View>
      <FlatList data={h} keyExtractor={(x) => x.t} contentContainerStyle={{ paddingHorizontal: 16 }}
        ListEmptyComponent={<Text style={s.mu}>{acc ? "Belum ada posisi yang ditutup dalam 7 hari terakhir." : "Hubungkan EA dulu di tab Hubungkan."}</Text>}
        renderItem={({ item: x }) => (
          <View style={s.li}>
            <View><Text style={s.tx}>{x.y} {x.k} {x.v}</Text><Text style={s.mu}>{new Date(x.at * 1000).toLocaleString("id-ID")} · tutup {x.c}</Text></View>
            <Text style={{ color: x.pl >= 0 ? C.ok : C.er, fontWeight: "700", fontVariant: ["tabular-nums"] }}>{signed(x.pl)}</Text>
          </View>
        )} />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg }, h: { color: C.tx, fontSize: 22, fontWeight: "800" }, mu: { color: C.mu, fontSize: 13 }, tx: { color: C.tx },
  sum: { fontSize: 28, fontWeight: "800", marginTop: 8, fontVariant: ["tabular-nums"] },
  li: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
});
