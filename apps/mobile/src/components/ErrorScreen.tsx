import { Pressable, ScrollView, Text, View } from "react-native";
import { C } from "../theme";

// Tampil bila ada error saat render, supaya tidak layar hitam kosong.
export function ErrorScreen({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, padding: 24, paddingTop: 64, gap: 12 }}>
      <Text style={{ color: C.er, fontSize: 18, fontWeight: "800" }}>Terjadi kesalahan di aplikasi</Text>
      <Text style={{ color: C.mu }}>Kirim teks di bawah ini ke pengembang.</Text>
      <ScrollView style={{ backgroundColor: C.card, borderRadius: 12, padding: 12 }}><Text selectable style={{ color: C.tx, fontSize: 12 }}>{String(error?.message ?? error)}{"\n"}{String(error?.stack ?? "").slice(0, 900)}</Text></ScrollView>
      <Pressable onPress={retry} style={{ backgroundColor: C.p, borderRadius: 16, padding: 14, alignItems: "center" }}><Text style={{ color: C.ink, fontWeight: "800" }}>Coba lagi</Text></Pressable>
    </View>
  );
}
