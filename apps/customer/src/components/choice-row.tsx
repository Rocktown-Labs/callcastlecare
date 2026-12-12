import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  check: {
    alignItems: "center",
    borderColor: colors.line,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  checkOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  detail: { ...type.caption, color: colors.inkMuted, marginTop: 2 },
  icon: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  row: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderRadius: radius.md,
    borderWidth: 2,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  rowSelected: { borderColor: colors.ink },
  text: { flex: 1 },
  title: { ...type.headline, color: colors.ink },
});

interface ChoiceRowProps {
  accessory?: ReactNode;
  detail?: string;
  multi?: boolean;
  onPress: () => void;
  selected: boolean;
  symbol?: SFSymbol;
  title: string;
}

/** A selectable row; selection shows as an ink border and a check, not a tint. */
export const ChoiceRow = ({
  accessory,
  detail,
  multi = false,
  onPress,
  selected,
  symbol,
  title,
}: ChoiceRowProps) => (
  <PressScale
    accessibilityRole={multi ? "checkbox" : "radio"}
    accessibilityState={multi ? { checked: selected } : { selected }}
    haptic
    onPress={onPress}
    style={[styles.row, selected && styles.rowSelected]}
  >
    {symbol ? (
      <View style={styles.icon}>
        <SymbolView name={symbol} size={22} tintColor={colors.ink} />
      </View>
    ) : null}
    <View style={styles.text}>
      <Text style={styles.title}>{title}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
    {accessory}
    <View style={[styles.check, selected && styles.checkOn]}>
      {selected ? (
        <SymbolView
          name="checkmark"
          size={13}
          tintColor={colors.lime}
          weight="bold"
        />
      ) : null}
    </View>
  </PressScale>
);
