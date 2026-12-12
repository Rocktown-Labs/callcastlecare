import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { WEB_ORIGIN } from "@/lib/checkout-url";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  content: { gap: space.md, paddingBottom: 120, paddingHorizontal: space.page },
  display: {
    ...type.display,
    color: colors.ink,
    marginBottom: space.md,
    marginTop: space.sm,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.md },
  link: { ...type.callout, color: colors.inkMuted },
  links: { flexDirection: "row", gap: space.xl, marginTop: space.xl },
  root: { backgroundColor: colors.background },
  signIn: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flexDirection: "row",
    gap: space.lg,
    padding: space.lg,
  },
  signInBody: { ...type.caption, color: colors.inkMuted, marginTop: 2 },
  signInText: { flex: 1 },
  signInTitle: { ...type.headline, color: colors.ink },
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flexBasis: "47%",
    flexGrow: 1,
    gap: space.md,
    padding: space.lg,
  },
  tileLabel: { ...type.headline, color: colors.ink },
});

const open = (path: string) =>
  WebBrowser.openBrowserAsync(`${WEB_ORIGIN}${path}`, {
    controlsColor: colors.ink,
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  });

const tiles: { label: string; path: string; symbol: SFSymbol }[] = [
  { label: "Help", path: "/help", symbol: "lifepreserver" },
  { label: "FAQ", path: "/faq", symbol: "questionmark.bubble" },
  { label: "Service areas", path: "/service-areas", symbol: "map" },
  { label: "Earn with us", path: "/earn", symbol: "briefcase" },
];

const links: { label: string; path: string }[] = [
  { label: "Privacy", path: "/privacy" },
  { label: "Terms", path: "/terms" },
];

export const AccountScreen = () => (
  <ScrollView
    contentContainerStyle={styles.content}
    contentInsetAdjustmentBehavior="automatic"
    style={styles.root}
  >
    <Text accessibilityRole="header" style={styles.display}>
      Account
    </Text>

    <PressScale
      accessibilityRole="button"
      haptic
      onPress={() => void open("/sign-in")}
      style={styles.signIn}
    >
      <View style={styles.avatar}>
        <SymbolView name="person.fill" size={26} tintColor={colors.white} />
      </View>
      <View style={styles.signInText}>
        <Text style={styles.signInTitle}>Sign in</Text>
        <Text style={styles.signInBody}>See bookings, plans and receipts</Text>
      </View>
      <SymbolView name="chevron.right" size={14} tintColor={colors.inkSubtle} />
    </PressScale>

    <View style={styles.grid}>
      {tiles.map((tile) => (
        <PressScale
          accessibilityRole="link"
          haptic
          key={tile.path}
          onPress={() => void open(tile.path)}
          style={styles.tile}
        >
          <SymbolView name={tile.symbol} size={24} tintColor={colors.ink} />
          <Text style={styles.tileLabel}>{tile.label}</Text>
        </PressScale>
      ))}
    </View>

    <View style={styles.links}>
      {links.map((link) => (
        <Text
          accessibilityRole="link"
          key={link.path}
          onPress={() => void open(link.path)}
          style={styles.link}
        >
          {link.label}
        </Text>
      ))}
    </View>
  </ScrollView>
);
