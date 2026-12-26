import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/button";
import { formatDollars } from "@/lib/catalog";
import type { ComboPlan } from "@/lib/catalog";
import { serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const AVATAR = 40;
const AVATAR_OVERLAP = 12;

const styles = StyleSheet.create({
  avatar: {
    borderColor: colors.raised,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: AVATAR,
    width: AVATAR,
  },
  avatarStacked: { marginLeft: -AVATAR_OVERLAP },
  avatars: { flexDirection: "row" },
  cadence: {
    ...type.caption,
    backgroundColor: colors.limeGlow,
    borderRadius: radius.pill,
    color: colors.lime,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  card: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: "hidden",
    padding: space.xl,
  },
  description: { ...type.callout, color: colors.textMuted, marginTop: 4 },
  divider: {
    backgroundColor: colors.line,
    height: StyleSheet.hairlineWidth,
    marginVertical: space.lg,
  },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  from: { ...type.caption, color: colors.textSubtle },
  include: { alignItems: "center", flexDirection: "row", gap: space.md },
  includeLabel: { ...type.callout, color: colors.text },
  includes: { gap: 10 },
  name: { ...type.title, color: colors.text, marginTop: space.lg },
  per: { ...type.callout, color: colors.textMuted },
  price: {
    color: colors.text,
    fontSize: 30,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  priceRow: { alignItems: "baseline", flexDirection: "row", gap: 2 },
  quantity: {
    color: colors.lime,
    fontSize: 15,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    width: 26,
  },
  top: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

interface PlanCardProps {
  onStart: () => void;
  plan: ComboPlan;
  width?: number;
}

/** A monthly plan: who comes, how often, what's included, from what price. */
export const PlanCard = ({ onStart, plan, width }: PlanCardProps) => (
  <View
    accessibilityLabel={`${plan.name}, ${plan.cadence}, from ${formatDollars(plan.fromCents)} a month`}
    style={[styles.card, width ? { width } : null]}
  >
    <LinearGradient
      colors={[colors.limeGlow, colors.scrimClear]}
      end={{ x: 0.2, y: 0.6 }}
      pointerEvents="none"
      start={{ x: 1, y: 0 }}
      style={StyleSheet.absoluteFill}
    />
    <View style={styles.top}>
      <View style={styles.avatars}>
        {plan.requiredServices.map((id, index) => (
          <Image
            accessibilityIgnoresInvertColors
            contentFit="cover"
            key={id}
            source={serviceImages[id]}
            style={[styles.avatar, index > 0 && styles.avatarStacked]}
          />
        ))}
      </View>
      <Text style={styles.cadence}>{plan.cadence}</Text>
    </View>

    <Text style={styles.name}>{plan.name}</Text>
    <Text style={styles.description}>{plan.description}</Text>

    <View style={styles.divider} />
    <View style={styles.includes}>
      {plan.includes.map((item) => (
        <View key={item.label} style={styles.include}>
          <Text style={styles.quantity}>{item.quantity.replace("x", "×")}</Text>
          <Text style={styles.includeLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
    <View style={styles.divider} />

    <View style={styles.footer}>
      <View>
        <Text style={styles.from}>from</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatDollars(plan.fromCents)}</Text>
          <Text style={styles.per}>/mo</Text>
        </View>
      </View>
      <Button compact icon="arrow.right" label="Start plan" onPress={onStart} />
    </View>
  </View>
);
