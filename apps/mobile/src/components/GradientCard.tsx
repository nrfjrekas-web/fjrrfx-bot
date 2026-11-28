import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { C } from "../theme";

export function GradientCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ overflow: "hidden", borderRadius: 28, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id="a" cx="90%" cy="0%" r="85%"><Stop offset="0" stopColor={C.hi} stopOpacity={0.3} /><Stop offset="1" stopColor={C.card} stopOpacity={0} /></RadialGradient>
          <RadialGradient id="b" cx="0%" cy="100%" r="70%"><Stop offset="0" stopColor={C.cyan} stopOpacity={0.14} /><Stop offset="1" stopColor={C.card} stopOpacity={0} /></RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#a)" /><Rect width="100%" height="100%" fill="url(#b)" />
      </Svg>
      {children}
    </View>
  );
}
