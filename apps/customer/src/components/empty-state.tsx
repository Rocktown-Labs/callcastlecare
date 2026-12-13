import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  actions: { alignSelf: "stretch", gap: space.sm, marginTop: space.xxl },
  body: {
    ...type.body,
    color: colors.textMuted,
    maxWidth: 300,
    textAlign: "center",
  },
  icon: {
    alignItems: "center",
    backgroundColor: colors.limeGlow,
    borderRadius: radius.pill,
    height: 76,
    justifyContent: "center",
    marginBottom: space.lg,
    width: 76,
  },
  root: {
    alignItems: "center",
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: space.sm,
    padding: space.xxl,
    paddingTop: space.section,
  },
  title: { ...type.title, color: colors.text, textAlign: "center" },
});

interface EmptyStateProps {
  actions?: ReactNode;
  body: string;
  symbol: SFSymbol;
  title: string;
}

export const EmptyState = ({
  actions,
  body,
  symbol,
  title,
}: EmptyStateProps) => (
  <View style={styles.root}>
    <View style={styles.icon}>
      <SymbolView name={symbol} size={32} tintColor={colors.lime} />
    </View>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.body}>{body}</Text>
    {actions ? <View style={styles.actions}>{actions}</View> : null}
  </View>
);
