import { StyleSheet, View } from "react-native";
import Svg, { Defs, Line, LinearGradient, Path, Polygon, Rect, Stop } from "react-native-svg";
import { C } from "../theme";

const K = [[14, 60, 86, 66, 80, 1], [26, 52, 80, 58, 74, 0], [38, 48, 76, 54, 70, 1], [50, 40, 70, 48, 64, 1], [62, 34, 64, 40, 58, 0], [74, 26, 56, 32, 50, 1], [86, 20, 50, 26, 44, 1], [98, 14, 44, 20, 38, 1], [110, 8, 38, 14, 32, 1]];

// Hiasan candlestick + panah naik di dalam kartu (dekoratif, bukan data).
export function CandleArt({ opacity = 1 }: { opacity?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Svg width="100%" height="100%" viewBox="0 0 120 100" preserveAspectRatio="xMaxYMax slice">
        <Defs><LinearGradient id="cA" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor={C.cyan} stopOpacity={0.1} /><Stop offset="1" stopColor={C.p} stopOpacity={0.95} /></LinearGradient></Defs>
        {K.map(([x, wt, wb, bt, bb, up], i) => <Line key={"w" + i} x1={x} y1={wt} x2={x} y2={wb} stroke={up ? C.hi : C.er} strokeOpacity={0.35} strokeWidth={0.7} />)}
        {K.map(([x, wt, wb, bt, bb, up], i) => <Rect key={"c" + i} x={x - 2.6} y={bt} width={5.2} height={bb - bt} rx={0.8} fill={up ? C.hi : C.er} fillOpacity={0.3} />)}
        <Path d="M4 88 L34 66 L52 74 L108 24" stroke="url(#cA)" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Polygon points="114,18 100,22 108,32" fill={C.hi} fillOpacity={0.9} />
      </Svg>
    </View>
  );
}
