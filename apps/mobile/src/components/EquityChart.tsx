import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { C } from "../theme";

// Garis equity kecil dan jelas (sparkline) untuk sesi ini.
export function EquityChart({ data, h = 42 }: { data: number[]; h?: number }) {
  const [w, setW] = useState(0), pad = 5, ok = data.length > 1;
  const mn = ok ? Math.min(...data) : 0, r = ok ? Math.max(...data) - mn || 1 : 1;
  const pts = ok ? data : [0, 0];
  const xy = pts.map((v, i) => [pad + (i / (pts.length - 1)) * Math.max(w - pad * 2, 1), ok ? h - pad - ((v - mn) / r) * (h - pad * 2) : h / 2]);
  const line = xy.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "), last = xy[xy.length - 1];
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h }} accessibilityLabel="Grafik equity sesi ini">
      {w > 0 && (
        <Svg width={w} height={h}>
          <Path d={line} stroke={C.hi} strokeOpacity={0.18} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d={line} stroke={C.hi} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={last[0]} cy={last[1]} r={3.2} fill={C.hi} />
        </Svg>
      )}
    </View>
  );
}
