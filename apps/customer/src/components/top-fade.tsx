import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/theme";

const styles = StyleSheet.create({
  fade: { left: 0, position: "absolute", right: 0, top: 0 },
});

/** Fades scrolled content out under the status bar on header-less tabs. */
export const TopFade = () => {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={[colors.background, colors.scrimClear]}
      locations={[0.55, 1]}
      pointerEvents="none"
      style={[styles.fade, { height: insets.top + 16 }]}
    />
  );
};
