import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { C, money } from "../theme";
import { accName, useAccount } from "../lib/useAccount";

const COLOR: Record<string, string> = { armed: C.ok, paused: C.wn, risk_stopped: C.er };

// Pilih akun MT5 yang dipantau. Pilihan diingat di HP.
export function AccountSwitcher() {
  const { accounts, acc, select } = useAccount();
  if (!accounts?.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 2 }}>
      {accounts.map((a) => {
        const on = a.id === acc?.id, off = Date.now() - (a.lastHeartbeatAt?.toMillis() ?? 0) > 30000, col = off ? C.er : COLOR[a.state] ?? C.mu;
        return (
          <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => select(a.id)} style={[s.chip, on && s.on]}>
            <View style={s.row}><View style={[s.dot, { backgroundColor: col }]} /><Text style={[s.n, on && { color: C.tx }]} numberOfLines={1}>{accName(a)}</Text></View>
            <Text style={s.e}>{off ? "offline" : money(a.equity)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  chip: { minWidth: 118, maxWidth: 190, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 8, paddingHorizontal: 12 },
  on: { borderColor: C.hi, backgroundColor: C.raise }, row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 }, n: { color: C.mu, fontWeight: "700", fontSize: 13, flexShrink: 1 }, e: { color: C.mu, fontSize: 12, marginTop: 2, fontVariant: ["tabular-nums"] },
});
