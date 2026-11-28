import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "../src/lib/firebase";
import { C } from "../src/theme";
import "../src/lib/push";

export default function Layout() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (user === undefined) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Protected guard={!!user}><Stack.Screen name="(tabs)" /></Stack.Protected>
        <Stack.Protected guard={!user}><Stack.Screen name="login" /></Stack.Protected>
      </Stack>
    </>
  );
}
