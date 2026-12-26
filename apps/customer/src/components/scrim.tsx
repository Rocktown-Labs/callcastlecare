import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

import { colors } from "@/theme";

interface ScrimProps {
  /** Where the fade reaches full strength, 0 to 1 from the top. */
  solidAt?: number;
  /** Where the fade starts, 0 to 1 from the top. */
  startAt?: number;
  style?: StyleProp<ViewStyle>;
}

/** Fades a photo into the app's navy so type on top stays readable. */
export const Scrim = ({ solidAt = 1, startAt = 0.35, style }: ScrimProps) => (
  <LinearGradient
    colors={[colors.scrimClear, colors.scrimSoft, colors.scrimSolid]}
    locations={[startAt, (startAt + solidAt) / 2, solidAt]}
    pointerEvents="none"
    style={[StyleSheet.absoluteFill, style]}
  />
);
