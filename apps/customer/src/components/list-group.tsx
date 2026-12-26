import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { colors, radius, space, type } from "@/theme";

const ICON_SIZE = 32;

const styles = StyleSheet.create({
  detail: { ...type.caption, color: colors.textSubtle, marginTop: 2 },
  group: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  heading: {
    ...type.eyebrow,
    color: colors.textSubtle,
    marginBottom: space.sm,
    marginLeft: space.xs,
  },
  icon: {
    alignItems: "center",
    backgroundColor: colors.fill,
    borderCurve: "continuous",
    borderRadius: 9,
    height: ICON_SIZE,
    justifyContent: "center",
    width: ICON_SIZE,
  },
  label: { ...type.body, color: colors.text },
  labelDanger: { color: colors.danger },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: space.md,
    minHeight: 56,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  rows: { marginTop: -StyleSheet.hairlineWidth },
  separator: {
    backgroundColor: colors.line,
    height: StyleSheet.hairlineWidth,
    left: space.lg + ICON_SIZE + space.md,
    position: "absolute",
    right: 0,
    top: 0,
  },
  text: { flex: 1 },
  value: { ...type.callout, color: colors.textMuted },
});

interface ListGroupProps {
  children: ReactNode;
  heading?: string;
}

/**
 * An iOS grouped list on the dark card surface. Each row draws its own
 * inset separator on top; the inner view shifts up so the first one is
 * clipped by the group's rounded edge.
 */
export const ListGroup = ({ children, heading }: ListGroupProps) => (
  <View>
    {heading ? <Text style={styles.heading}>{heading}</Text> : null}
    <View style={styles.group}>
      <View style={styles.rows}>{children}</View>
    </View>
  </View>
);

interface ListRowProps {
  /** "external" marks rows that leave the app for the website. */
  accessory?: "chevron" | "external" | "none";
  danger?: boolean;
  detail?: string;
  icon: SFSymbol;
  label: string;
  onPress?: () => void;
  value?: string;
}

export const ListRow = ({
  accessory = "chevron",
  danger = false,
  detail,
  icon,
  label,
  onPress,
  value,
}: ListRowProps) => {
  const content = (
    <>
      <View style={styles.separator} />
      <View style={styles.icon}>
        <SymbolView
          name={icon}
          size={16}
          tintColor={danger ? colors.danger : colors.lime}
        />
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, danger && styles.labelDanger]}>
          {label}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {accessory === "none" ? null : (
        <SymbolView
          name={accessory === "external" ? "arrow.up.right" : "chevron.right"}
          size={12}
          tintColor={colors.textSubtle}
          weight="semibold"
        />
      )}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <PressScale
      accessibilityRole={accessory === "external" ? "link" : "button"}
      haptic
      onPress={onPress}
      style={styles.row}
    >
      {content}
    </PressScale>
  );
};
