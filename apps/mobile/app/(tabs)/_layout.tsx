import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../src/theme";
import { AccountProvider } from "../../src/lib/accounts";

const T = [["index", "Dashboard", "speedometer"], ["history", "Riwayat", "time"], ["notif", "Notifikasi", "notifications"], ["risk", "Risiko", "shield-checkmark"], ["connect", "Hubungkan", "link"]] as const;

export default function TabsLayout() {
  return (
    <AccountProvider>
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line, height: 62, paddingBottom: 6 }, tabBarActiveTintColor: C.hi, tabBarInactiveTintColor: C.mu, tabBarLabelStyle: { fontSize: 11, fontWeight: "600" } }}>
      {T.map(([n, t, i]) => <Tabs.Screen key={n} name={n} options={{ title: t, tabBarIcon: ({ color, size, focused }) => <Ionicons name={(focused ? i : `${i}-outline`) as any} size={size} color={color} /> }} />)}
    </Tabs>
    </AccountProvider>
  );
}

export { ErrorScreen as ErrorBoundary } from "../../src/components/ErrorScreen";
