import { Tabs } from "expo-router";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../../src/theme";
import { AccountProvider, useAccount } from "../../src/lib/accounts";

const T = [["index", "Dashboard", "speedometer"], ["history", "Laporan", "bar-chart"], ["notif", "Notifikasi", "notifications"], ["risk", "Risiko", "shield-checkmark"], ["connect", "Hubungkan", "link"]] as const;

function Inner() {
  const { unread } = useAccount();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: C.hi, tabBarInactiveTintColor: C.mu, tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      tabBarStyle: { backgroundColor: "#071615", borderTopColor: C.hi + "55", borderTopWidth: 1, height: 70, paddingBottom: 8, paddingTop: 6, borderTopLeftRadius: 26, borderTopRightRadius: 26, elevation: 16 },
    }}>
      {T.map(([n, t, i]) => (
        <Tabs.Screen key={n} name={n} options={{
          title: t, tabBarBadge: n === "notif" && unread > 0 ? unread : undefined, tabBarBadgeStyle: { backgroundColor: C.er, color: "#fff" },
          tabBarIcon: ({ color, size, focused }) => (
            <View style={{ width: 54, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: focused ? C.hi + "22" : "transparent", borderWidth: focused ? 1 : 0, borderColor: C.hi + "88", shadowColor: C.hi, shadowOpacity: focused ? 0.8 : 0, shadowRadius: 10, elevation: focused ? 6 : 0 }}>
              <Ionicons name={(focused ? i : `${i}-outline`) as any} size={size - 1} color={color} />
            </View>
          ),
        }} />
      ))}
    </Tabs>
  );
}

export default function TabsLayout() {
  return <AccountProvider><Inner /></AccountProvider>;
}

export { ErrorScreen as ErrorBoundary } from "../../src/components/ErrorScreen";
