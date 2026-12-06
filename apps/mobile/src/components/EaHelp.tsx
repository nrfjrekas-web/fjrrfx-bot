import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { C } from "../theme";
import { GradBtn } from "./ui";

const STEPS: [string, string][] = [
  ["VPS/PC menyala", "Pastikan VPS atau komputer yang menjalankan MetaTrader 5 hidup dan punya internet."],
  ["MT5 terbuka dan login", "MT5 harus terbuka dan login ke akun trading. Cek pojok kanan bawah: jangan tertulis 'Tidak ada koneksi'."],
  ["AutoTrading hijau", "Tombol Algo Trading di toolbar harus hijau, bukan merah."],
  ["EA terpasang di chart", "Pojok kanan atas chart harus ada nama FjrrFX-BOT dengan ikon senyum. Kalau tidak ada atau wajah sedih, pasang ulang EA dan centang Allow Algo Trading di tab Umum."],
  ["Cek tab Experts", "Buka Toolbox › Experts dan baca pesan merah terbaru. 'HTTP -1' atau error 4060 berarti URL belum ada di Tools › Options › Expert Advisors › Allow WebRequest."],
  ["Daftar URL WebRequest", "https://identitytoolkit.googleapis.com\nhttps://securetoken.googleapis.com\nhttps://firestore.googleapis.com\nhttps://exp.host"],
  ["Tunggu sampai 30 detik", "Setelah diperbaiki, status di aplikasi kembali aktif otomatis."],
  ["Masih offline?", "Buat kode pairing baru di tab Hubungkan, lalu isi ke PairCode di EA."],
];

export function EaHelpModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: "#000000B3", justifyContent: "center", padding: 18 }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ backgroundColor: "#1A2338", borderRadius: 24, borderWidth: 1, borderColor: C.hi + "88", padding: 16, maxHeight: "86%", gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Ionicons name="construct-outline" size={24} color={C.hi} />
            <Text style={{ color: C.tx, fontWeight: "900", fontSize: 18, flex: 1 }}>Cara memperbaiki EA offline</Text>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Tutup"><Ionicons name="close" size={22} color={C.mu} /></Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {STEPS.map(([t, d], i) => (
              <View key={t} style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.hi + "26", alignItems: "center", justifyContent: "center" }}><Text style={{ color: C.hi, fontWeight: "900" }}>{i + 1}</Text></View>
                <View style={{ flex: 1 }}><Text style={{ color: C.tx, fontWeight: "800" }}>{t}</Text><Text selectable style={{ color: C.mu, fontSize: 13, lineHeight: 19 }}>{d}</Text></View>
              </View>
            ))}
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <GradBtn row t="Hubungkan" icon="link-outline" tone="ghost" onPress={() => { onClose(); router.navigate("/connect" as any); }} />
            <GradBtn row t="Mengerti" icon="checkmark" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
