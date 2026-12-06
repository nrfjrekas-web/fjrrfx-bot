import { Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C, money } from "../theme";
import { accName, useAccount } from "../lib/accounts";

const COLOR: Record<string, string> = { armed: C.ok, paused: C.wn, risk_stopped: C.er };

// Pilih akun MT5 yang dipantau. Pilihan diingat di HP.
export function AccountSwitcher() {
  const { accounts, acc, select } = useAccount();
  if (!accounts?.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
      {accounts.map((a) => {
        const on = a.id === acc?.id, off = Date.now() - (a.lastHeartbeatAt?.toMillis() ?? 0) > 30000, col = off ? C.er : COLOR[a.state] ?? C.mu;
        return (
          <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => select(a.id)} style={[s.chip, on && s.on]}>
            <View style={[s.dot, { backgroundColor: col, shadowColor: col }]} />
            <View style={{ flexShrink: 1 }}><Text style={[s.n, on && { color: C.tx }]} numberOfLines={1}>{accName(a)}</Text><Text style={s.e}>{off ? "Offline" : money(a.equity)}</Text></View>
            <Ionicons name="chevron-forward" size={16} color={on ? C.hi : C.mu} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 140, maxWidth: 210, backgroundColor: "#1A2338CC", borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 10, paddingHorizontal: 14 },
  on: { borderColor: C.hi, backgroundColor: "#222D47", shadowColor: C.hi, shadowOpacity: 0.7, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  dot: { width: 11, height: 11, borderRadius: 6, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  n: { color: C.mu, fontWeight: "800", fontSize: 14 }, e: { color: C.mu, fontSize: 12, marginTop: 1, fontVariant: ["tabular-nums"] },
});
