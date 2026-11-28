import { useEffect, useRef, useState, ReactNode } from "react";
import { Animated, Easing, Pressable, PressableProps, StyleProp, Text, TextStyle, View, ViewStyle } from "react-native";

// Semua animasi memakai Animated bawaan React Native (tanpa dependensi tambahan, jalan di Expo Go).
export function FadeIn({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 500, delay: i * 80, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }]}>{children}</Animated.View>;
}

export function Pulse({ color, active = true, size = 22 }: { color: string; active?: boolean; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { v.setValue(0); return; }
    const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    l.start(); return () => l.stop();
  }, [active]);
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={{ position: "absolute", width: size, height: size, borderRadius: size, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.7] }) }] }} />
      <View style={{ width: size * 0.45, height: size * 0.45, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

export function CountUp({ value, format, style }: { value: number; format: (n: number) => string; style?: StyleProp<TextStyle> }) {
  const v = useRef(new Animated.Value(value)).current, [t, setT] = useState(value);
  useEffect(() => { const id = v.addListener(({ value }) => setT(value)); return () => v.removeListener(id); }, []);
  useEffect(() => { Animated.timing(v, { toValue: value, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value]);
  return <Text style={style}>{format(t)}</Text>;
}

export function PressScale({ children, style, flex, ...p }: PressableProps & { style?: StyleProp<ViewStyle>; flex?: boolean }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return (
    <Animated.View style={[flex ? { flex: 1 } : null, { transform: [{ scale: v }] }]}>
      <Pressable {...p} onPressIn={() => to(0.96)} onPressOut={() => to(1)} style={style}>{children}</Pressable>
    </Animated.View>
  );
}

export function Float({ children, amp = 7 }: { children: ReactNode; amp?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true })]));
    l.start(); return () => l.stop();
  }, []);
  return <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [amp, -amp] }) }] }}>{children}</Animated.View>;
}

export function Glow({ size, color }: { size: number; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 2000, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 2000, useNativeDriver: true })]));
    l.start(); return () => l.stop();
  }, []);
  return <Animated.View pointerEvents="none" style={{ position: "absolute", width: size, height: size, borderRadius: size, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.28] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) }] }} />;
}
