import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { PressScale } from "@/components/press-scale";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: space.sm,
    justifyContent: "center",
  },
  compact: { height: 40, paddingHorizontal: space.lg },
  disabled: { opacity: 0.4 },
  fill: { backgroundColor: colors.fill },
  label: { ...type.headline, fontWeight: "800" },
  labelCompact: { ...type.callout, fontWeight: "800" },
  labelFill: { color: colors.text },
  labelLime: { color: colors.limeInk },
  labelSoft: { color: colors.lime },
  lime: { backgroundColor: colors.lime },
  regular: { height: 56, paddingHorizontal: space.xl },
  soft: { backgroundColor: colors.limeGlow },
});

type Tone = "fill" | "lime" | "soft";

const toneStyles = {
  fill: { button: styles.fill, color: colors.text, label: styles.labelFill },
  lime: { button: styles.lime, color: colors.limeInk, label: styles.labelLime },
  soft: { button: styles.soft, color: colors.lime, label: styles.labelSoft },
} as const;

interface ButtonProps {
  accessibilityHint?: string;
  compact?: boolean;
  disabled?: boolean;
  icon?: SFSymbol;
  label: string;
  loading?: boolean;
  onPress: () => void;
  tone?: Tone;
}

/** Pill button. Lime is the one next step on a screen; fill and soft support it. */
export const Button = ({
  accessibilityHint,
  compact = false,
  disabled = false,
  icon,
  label,
  loading = false,
  onPress,
  tone = "lime",
}: ButtonProps) => {
  const toneStyle = toneStyles[tone];
  return (
    <PressScale
      accessibilityHint={accessibilityHint}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled }}
      disabled={disabled || loading}
      haptic
      onPress={onPress}
      style={[
        styles.base,
        compact ? styles.compact : styles.regular,
        toneStyle.button,
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={toneStyle.color} />
      ) : (
        <>
          <Text
            style={[
              compact ? styles.labelCompact : styles.label,
              toneStyle.label,
            ]}
          >
            {label}
          </Text>
          {icon ? (
            <SymbolView
              name={icon}
              size={compact ? 13 : 16}
              tintColor={toneStyle.color}
              weight="bold"
            />
          ) : null}
        </>
      )}
    </PressScale>
  );
};
