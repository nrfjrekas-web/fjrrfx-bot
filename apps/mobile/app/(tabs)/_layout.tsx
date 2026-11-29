import { Component, ReactNode } from "react";
import { Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../src/theme";
import { AccountProvider } from "../../src/lib/useAccount";

const T = [
  ["index", "Dashboard", "speedometer"],
  ["history", "Riwayat", "time"],
  ["notif", "Notifikasi", "notifications"],
  ["risk", "Risiko", "shield-checkmark"],
  ["connect", "Hubungkan", "link"],
] as const;

class TabErrorBoundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(error: any) {
    return { err: error?.message ?? String(error) };
  }
  render() {
    if (this.state.err) {
      return (
        <View style={{ flex: 1, backgroundColor: C.bg, padding: 20, justifyContent: "center", gap: 8 }}>
          <Text style={{ color: C.er, fontWeight: "800", fontSize: 16 }}>Gagal memuat halaman</Text>
          <Text style={{ color: C.tx, fontSize: 13 }}>{this.state.err}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function TabsLayout() {
  return (
    <TabErrorBoundary>
      <AccountProvider>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 62, paddingBottom: 6 },
            tabBarActiveTintColor: C.hi,
            tabBarInactiveTintColor: C.mu,
            tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
          }}
        >
          {T.map(([n, t, i]) => (
            <Tabs.Screen
              key={n}
              name={n}
              options={{
                title: t,
                tabBarIcon: ({ color, size, focused }) => (
                  <Ionicons name={(focused ? i : `${i}-outline`) as any} size={size} color={color} />
                ),
              }}
            />
          ))}
        </Tabs>
      </AccountProvider>
    </TabErrorBoundary>
  );
}
