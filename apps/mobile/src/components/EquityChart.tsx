import Svg, { Defs, LinearGradient, Stop, Path } from "react-native-svg";
import { C } from "../theme";

export function EquityChart({ data, w = 320, h = 96 }: { data: number[]; w?: number; h?: number }) {
  if (data.length < 2) return null;
  const mn = Math.min(...data), r = Math.max(...data) - mn || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 8 - ((v - mn) / r) * (h - 16)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" accessibilityLabel="Grafik equity virtual">
      <Defs><LinearGradient id="g" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.hi} stopOpacity={0.35} /><Stop offset="1" stopColor={C.hi} stopOpacity={0} /></LinearGradient></Defs>
      <Path d={`${line} L${w} ${h} L0 ${h} Z`} fill="url(#g)" />
      <Path d={line} stroke={C.hi} strokeWidth={7} strokeOpacity={0.15} fill="none" strokeLinejoin="round" />
      <Path d={line} stroke={C.hi} strokeWidth={2} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}
