import { useEffect, useRef, useState } from "react";
import { Image, Linking, Pressable, ScrollView, Text, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { httpsOnly, useBanners } from "../lib/banners";
import { Ico } from "./ui";

// Carousel banner promosi/support/iklan. Isi diatur dari koleksi Firestore "banners".
export function PromoBanner({ place }: { place: "dashboard" | "laporan" }) {
  const list = useBanners(place);
  const [i, setI] = useState(0), [w, setW] = useState(0), [hide, setHide] = useState(false);
  const ref = useRef<ScrollView>(null);
  useEffect(() => {
    if (list.length < 2 || !w) return;
    const t = setInterval(() => setI((p) => { const n = (p + 1) % list.length; ref.current?.scrollTo({ x: n * w, animated: true }); return n; }), 5500);
    return () => clearInterval(t);
  }, [list.length, w]);
  if (!list.length || hide) return null;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 8 }}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => w && setI(Math.round(e.nativeEvent.contentOffset.x / w))}>
        {list.map((b) => {
          const link = httpsOnly(b.linkUrl), img = httpsOnly(b.imageUrl);
          return (
            <Pressable key={b.id} disabled={!link} accessibilityRole={link ? "link" : undefined} accessibilityLabel={`${b.tag ?? "Sponsor"}: ${b.title}`} onPress={() => link && Linking.openURL(link).catch(() => {})} style={[s.card, { width: w || undefined }]}>
              <View style={s.tagRow}><Text style={s.tag}>{b.tag || "Sponsor"}</Text>{list.length === 1 && <Pressable onPress={() => setHide(true)} hitSlop={10} accessibilityLabel="Tutup banner"><Ionicons name="close" size={16} color={C.mu} /></Pressable>}</View>
              <View style={s.row}>
                {img ? <Image source={{ uri: img }} style={s.img} accessibilityIgnoresInvertColors /> : <Ico name="megaphone-outline" color={C.hi} size={24} />}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.t} numberOfLines={2}>{b.title}</Text>
                  {!!b.subtitle && <Text style={s.sub} numberOfLines={2}>{b.subtitle}</Text>}
                </View>
                {link && <View style={s.cta}><Text style={s.ctaT}>{b.cta || "Lihat"}</Text><Ionicons name="chevron-forward" size={14} color={C.ink} /></View>}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      {list.length > 1 && <View style={s.dots}>{list.map((b, k) => <View key={b.id} style={[s.dot, k === i && s.dotOn]} />)}</View>}
    </View>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: "#0A1F1D", borderRadius: 22, borderWidth: 1, borderColor: C.hi + "55", padding: 14, gap: 8, shadowColor: C.hi, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 5 },
  tagRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, tag: { color: C.mu, fontSize: 10.5, fontWeight: "800", letterSpacing: 0.6, textTransform: "uppercase" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 }, img: { width: 62, height: 62, borderRadius: 14, backgroundColor: C.raise },
  t: { color: C.tx, fontWeight: "900", fontSize: 15 }, sub: { color: C.mu, fontSize: 12.5 },
  cta: { flexDirection: "row", alignItems: "center", gap: 2, backgroundColor: C.p, borderRadius: 99, paddingVertical: 8, paddingLeft: 14, paddingRight: 10 }, ctaT: { color: C.ink, fontWeight: "900", fontSize: 13 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.line }, dotOn: { width: 18, backgroundColor: C.hi },
});
