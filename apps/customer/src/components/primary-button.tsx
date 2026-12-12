import { StyleSheet, Text } from "react-native";

import { PressScale } from "@/components/press-scale";
import { colors, radius, type } from "@/theme";

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: radius.pill,
    height: 56,
    justifyContent: "center",
  },
  disabled: { opacity: 0.35 },
  ink: { backgroundColor: colors.ink },
  label: { ...type.headline, color: colors.white },
  labelOnLime: { color: colors.ink },
  lime: { backgroundColor: colors.lime },
});

interface PrimaryButtonProps {
  disabled?: boolean;
  label: string;
  onPress: () => void;
  tone?: "ink" | "lime";
}

export const PrimaryButton = ({
  disabled = false,
  label,
  onPress,
  tone = "ink",
}: PrimaryButtonProps) => (
  <PressScale
    accessibilityRole="button"
    accessibilityState={{ disabled }}
    disabled={disabled}
    haptic
    onPress={onPress}
    style={[
      styles.button,
      tone === "lime" ? styles.lime : styles.ink,
      disabled && styles.disabled,
    ]}
  >
    <Text style={[styles.label, tone === "lime" && styles.labelOnLime]}>
      {label}
    </Text>
  </PressScale>
);
