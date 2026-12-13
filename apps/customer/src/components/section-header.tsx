import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, space, type } from "@/theme";

const styles = StyleSheet.create({
  action: { alignItems: "center", flexDirection: "row", gap: 4 },
  actionText: { ...type.callout, color: colors.lime, fontWeight: "700" },
  root: {
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: space.md,
  },
  subtitle: { ...type.callout, color: colors.textMuted, marginTop: 2 },
  text: { flex: 1 },
  title: { ...type.title, color: colors.text },
});

interface SectionHeaderProps {
  actionLabel?: string;
  onAction?: () => void;
  subtitle?: string;
  title: string;
}

export const SectionHeader = ({
  actionLabel,
  onAction,
  subtitle,
  title,
}: SectionHeaderProps) => (
  <View style={styles.root}>
    <View style={styles.text}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {actionLabel && onAction ? (
      <Pressable
        accessibilityRole="button"
        hitSlop={10}
        onPress={onAction}
        style={styles.action}
      >
        <Text style={styles.actionText}>{actionLabel}</Text>
        <SymbolView
          name="chevron.right"
          size={11}
          tintColor={colors.lime}
          weight="bold"
        />
      </Pressable>
    ) : null}
  </View>
);
