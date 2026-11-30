import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { PressScale } from "./anim";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
let n = 0;

export function Grad({ colors }: { colors: [string, string] }) {
  const id = useRef("g" + ++n).current;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={colors[0]} /><Stop offset="1" stopColor={colors[1]} /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

const TONE = { mint: { c: ["#1EE6A8", "#35F0D0"] as [string, string], glow: C.hi, tx: C.ink }, ghost: { c: ["#0E2D2B", "#123A37"] as [string, string], glow: C.cyan, tx: C.tx }, danger: { c: ["#D02A42", "#8E1B2C"] as [string, string], glow: C.er, tx: "#fff" } };

// Tombol bergradasi dengan ikon dan cahaya neon.
export function GradBtn({ t, icon, onPress, off, tone = "mint", row }: { t: string; icon?: IconName; onPress: () => void; off?: boolean; tone?: keyof typeof TONE; row?: boolean }) {
  const k = TONE[tone];
  return (
    <PressScale flex={row} disabled={off} onPress={onPress} accessibilityRole="button"
      style={{ borderRadius: 18, overflow: "hidden", backgroundColor: k.c[0], borderWidth: tone === "ghost" ? 1 : 0, borderColor: C.cyan + "55", shadowColor: k.glow, shadowOpacity: 0.7, shadowRadius: 14, shadowOffset: { width: 0, height: 0 }, elevation: off ? 0 : 9, opacity: off ? 0.4 : 1 }}>
      <Grad colors={k.c} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 15, paddingHorizontal: 10 }}>
        {icon && <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: tone === "ghost" ? C.cyan : tone === "mint" ? "#03201A26" : "#ffffff26" }}><Ionicons name={icon} size={15} color={tone === "ghost" ? C.ink : k.tx} /></View>}
        <Text style={{ color: k.tx, fontWeight: "900", fontSize: 15, letterSpacing: 0.2 }}>{t}</Text>
      </View>
    </PressScale>
  );
}

export function Ico({ name, color = C.hi, size = 18 }: { name: IconName; color?: string; size?: number }) {
  return <View style={{ width: size + 14, height: size + 14, borderRadius: (size + 14) / 2, backgroundColor: color + "1F", alignItems: "center", justifyContent: "center" }}><Ionicons name={name} size={size} color={color} /></View>;
}

// Kartu dengan tepi neon. Latar SOLID: latar transparan + bayangan Android menimbulkan kotak hitam di dalam kartu.
export const glass = { backgroundColor: "#0A1F1D", borderRadius: 22, borderWidth: 1, borderColor: C.hi + "55", shadowColor: C.hi, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 5 } as const;

export function Chips<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {options.map(([v, l]) => (
        <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
          style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: v === value ? C.hi : C.line, backgroundColor: v === value ? C.hi + "26" : "#0A1F1D99" }}>
          <Text style={{ color: v === value ? C.hi : C.mu, fontWeight: "800", fontSize: 12.5 }}>{l}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

// Pilihan dropdown (daftar muncul di tengah layar).
export function Dropdown<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const [open, setOpen] = useState(false);
  const cur = options.find(([v]) => v === value)?.[1] ?? "";
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${cur}`}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#0A1F1D", borderRadius: 16, borderWidth: 1, borderColor: C.hi + "55", paddingVertical: 10, paddingHorizontal: 14 }}>
        <View style={{ flex: 1 }}><Text style={{ color: C.mu, fontSize: 11 }}>{label}</Text><Text style={{ color: C.tx, fontWeight: "800", fontSize: 14 }} numberOfLines={1}>{cur}</Text></View>
        <Ionicons name="chevron-down" size={18} color={C.hi} />
      </Pressable>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#000000B3", justifyContent: "center", padding: 28 }} onPress={() => setOpen(false)}>
          <Pressable onPress={() => {}} style={{ backgroundColor: "#0A1F1D", borderRadius: 22, borderWidth: 1, borderColor: C.hi + "88", padding: 8, maxHeight: "70%" }}>
            <Text style={{ color: C.mu, fontWeight: "800", padding: 12 }}>{label}</Text>
            <ScrollView>
              {options.map(([v, l]) => (
                <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => { onChange(v); setOpen(false); }}
                  style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14, backgroundColor: v === value ? C.hi + "22" : "transparent" }}>
                  <Text style={{ color: v === value ? C.hi : C.tx, fontWeight: "800", fontSize: 15 }}>{l}</Text>
                  {v === value && <Ionicons name="checkmark-circle" size={20} color={C.hi} />}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
