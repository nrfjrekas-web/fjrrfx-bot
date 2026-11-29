import { ReactNode } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { C } from "../theme";
import { NeonBg } from "./NeonBg";

export function Screen({ children, banner }: { children: ReactNode; banner?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <NeonBg />
      <SafeAreaView style={{ flex: 1 }}>
        {banner && <View style={{ backgroundColor: "#3a1416cc", paddingVertical: 6 }}><Text style={{ color: C.er, textAlign: "center", fontSize: 12, fontWeight: "800", letterSpacing: 0.5 }}>AKUN REAL — TRANSAKSI MEMAKAI UANG SUNGGUHAN</Text></View>}
        {children}
      </SafeAreaView>
    </View>
  );
}
