import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Line, Polygon, RadialGradient, Rect, Stop } from "react-native-svg";
import { C } from "../theme";

const K = [[58, 150, 178, 156, 172, 1], [66, 142, 170, 148, 164, 0], [74, 134, 162, 140, 156, 1], [82, 126, 154, 132, 148, 1], [90, 116, 146, 122, 140, 0], [98, 108, 136, 114, 130, 1]];

// Latar neon: cahaya sudut, garis diagonal, dan siluet candlestick.
export function NeonBg() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="nA" cx="0" cy="0" r="1" gradientUnits="objectBoundingBox"><Stop offset="0" stopColor={C.hi} stopOpacity={0.34} /><Stop offset="1" stopColor={C.hi} stopOpacity={0} /></RadialGradient>
          <RadialGradient id="nB" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={C.cyan} stopOpacity={0.26} /><Stop offset="1" stopColor={C.cyan} stopOpacity={0} /></RadialGradient>
          <RadialGradient id="nC" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={C.hi} stopOpacity={0.16} /><Stop offset="1" stopColor={C.hi} stopOpacity={0} /></RadialGradient>
        </Defs>
        <Circle cx="0" cy="0" r="75" fill="url(#nB)" />
        <Circle cx="100" cy="205" r="85" fill="url(#nB)" />
        <Circle cx="92" cy="30" r="50" fill="url(#nC)" />
        {[14, 22, 30, 38].map((o, i) => <Line key={"a" + i} x1="0" y1={o} x2={o} y2="0" stroke={C.hi} strokeOpacity={0.55 - i * 0.1} strokeWidth={i === 1 ? 0.6 : 0.25} />)}
        <Polygon points="0,8 8,0 14,0 0,14" fill={C.hi} fillOpacity={0.07} />
        {[14, 22, 30, 38].map((o, i) => <Line key={"b" + i} x1="100" y1={200 - o} x2={100 - o} y2="200" stroke={C.cyan} strokeOpacity={0.5 - i * 0.09} strokeWidth={i === 1 ? 0.6 : 0.25} />)}
        <Rect x="0" y="0" width="100" height="200" fill="none" />
        {K.map(([x, wt, wb, bt, bb, up], i) => (
          <Line key={"w" + i} x1={x} y1={wt - 100} x2={x} y2={wb - 100} stroke={up ? C.hi : C.er} strokeOpacity={0.16} strokeWidth={0.5} />
        ))}
        {K.map(([x, wt, wb, bt, bb, up], i) => (
          <Rect key={"c" + i} x={x - 2} y={bt - 100} width={4} height={bb - bt} fill={up ? C.hi : C.er} fillOpacity={0.14} />
        ))}
      </Svg>
    </View>
  );
}
