import { Image } from "expo-image";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { useBooking } from "@/lib/booking";
import { comboPlans, formatDollars, services } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";
import { serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  content: { gap: space.md, paddingBottom: 120, paddingHorizontal: space.page },
  display: {
    ...type.display,
    color: colors.ink,
    marginBottom: space.md,
    marginTop: space.sm,
  },
  grid: { flexDirection: "row", gap: space.md },
  list: { gap: space.sm },
  planPer: { ...type.caption, color: colors.inkMuted },
  planPrice: {
    ...type.headline,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
  planRow: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  planText: { flex: 1 },
  root: { backgroundColor: colors.background },
  section: { ...type.title, color: colors.ink, marginTop: space.xxl },
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flex: 1,
    gap: 4,
    padding: space.md,
  },
  tileDetail: { ...type.caption, color: colors.inkMuted },
  tileImage: {
    aspectRatio: 4 / 3,
    borderRadius: radius.sm,
    marginBottom: space.sm,
    width: "100%",
  },
  tileName: { ...type.headline, color: colors.ink },
  tilePrice: {
    ...type.callout,
    color: colors.ink,
    fontWeight: "800",
    marginTop: space.sm,
  },
  wide: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flexDirection: "row",
    overflow: "hidden",
  },
  wideImage: { width: 150 },
  wideText: { flex: 1, gap: 4, padding: space.lg },
});

export const ServicesScreen = () => {
  const { update } = useBooking();
  const book = (ids: readonly ServiceId[]) => {
    update({ planId: null, services: [...ids] });
    router.push("/book");
  };

  const [featured, ...rest] = services;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      style={styles.root}
    >
      <Text accessibilityRole="header" style={styles.display}>
        Services
      </Text>

      {featured ? (
        <PressScale
          accessibilityLabel={`${featured.name}, from ${formatDollars(featured.startingCents)}`}
          accessibilityRole="button"
          haptic
          onPress={() => book([featured.id])}
          style={styles.wide}
        >
          <View style={styles.wideText}>
            <Text style={styles.tileName}>{featured.name}</Text>
            <Text style={styles.tileDetail}>{featured.tagline}</Text>
            <Text style={styles.tilePrice}>
              from {formatDollars(featured.startingCents)}
            </Text>
          </View>
          <Image
            contentFit="cover"
            source={serviceImages[featured.id]}
            style={styles.wideImage}
          />
        </PressScale>
      ) : null}

      <View style={styles.grid}>
        {rest.map((service) => (
          <PressScale
            accessibilityLabel={`${service.name}, from ${formatDollars(service.startingCents)}`}
            accessibilityRole="button"
            haptic
            key={service.id}
            onPress={() => book([service.id])}
            style={styles.tile}
          >
            <Image
              contentFit="cover"
              source={serviceImages[service.id]}
              style={styles.tileImage}
            />
            <Text style={styles.tileName}>{service.name}</Text>
            <Text numberOfLines={2} style={styles.tileDetail}>
              {service.tagline}
            </Text>
          </PressScale>
        ))}
      </View>

      <Text accessibilityRole="header" style={styles.section}>
        Monthly plans
      </Text>
      <View style={styles.list}>
        {comboPlans.map((plan) => (
          <PressScale
            accessibilityLabel={`${plan.name}, from ${formatDollars(plan.fromCents)} a month`}
            accessibilityRole="button"
            haptic
            key={plan.id}
            onPress={() => book(plan.requiredServices)}
            style={styles.planRow}
          >
            <View style={styles.planText}>
              <Text style={styles.tileName}>{plan.name}</Text>
              <Text style={styles.tileDetail}>{plan.description}</Text>
            </View>
            <Text style={styles.planPrice}>
              {formatDollars(plan.fromCents)}
              <Text style={styles.planPer}>/mo</Text>
            </Text>
          </PressScale>
        ))}
      </View>
    </ScrollView>
  );
};
