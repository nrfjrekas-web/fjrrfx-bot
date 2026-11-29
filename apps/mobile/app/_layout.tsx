import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import * as Updates from "expo-updates";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "../src/lib/firebase";
import { C } from "../src/theme";

function Ota() {
  const { isUpdatePending } = Updates.useUpdates();
  useEffect(() => {
    if (isUpdatePending) {
      Alert.alert(
        "Pembaruan siap",
        "Mulai ulang aplikasi untuk memakai versi terbaru.",
        [{ text: "Nanti" }, { text: "Mulai ulang", onPress: () => Updates.reloadAsync() }]
      );
    }
  }, [isUpdatePending]);
  return null;
}

export default function Layout() {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  if (user === undefined) return null;

  return (
    <>
      <StatusBar style="light" />
      <Ota />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
