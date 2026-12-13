import { Image } from "expo-image";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { PlanCard } from "@/components/plan-card";
import { Scrim } from "@/components/scrim";
import { SectionHeader } from "@/components/section-header";
import { TopFade } from "@/components/top-fade";
import { useBooking } from "@/lib/booking";
import { comboPlans, formatDollars, services } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";
import { serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  chip: {
    ...type.caption,
    backgroundColor: colors.fillPressed,
    borderRadius: radius.pill,
    color: colors.text,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: space.md,
  },
  content: {
    gap: space.lg,
    paddingBottom: 140,
    paddingHorizontal: space.page,
    paddingTop: space.lg,
  },
  display: { ...type.display, color: colors.text },
  footer: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.lg,
  },
  from: { ...type.caption, color: colors.textSubtle },
  intro: { ...type.body, color: colors.textMuted, marginTop: 4 },
  page: { backgroundColor: colors.background },
  per: { ...type.callout, color: colors.textMuted },
  plans: { gap: space.lg, marginTop: space.section - space.lg },
  price: {
    color: colors.text,
    fontSize: 26,
    fontVariant: ["tabular-nums"],
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  priceRow: { alignItems: "baseline", flexDirection: "row", gap: 3 },
  screen: { backgroundColor: colors.background, flex: 1 },
  service: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.xl,
    borderWidth: 1,
    height: 340,
    justifyContent: "flex-end",
    overflow: "hidden",
    padding: space.xl,
  },
  serviceName: { ...type.title, color: colors.text },
  tagline: { ...type.callout, color: colors.textMuted, marginTop: 4 },
  top: { marginBottom: space.sm },
});

export const ServicesScreen = () => {
  const insets = useSafeAreaInsets();
  const { update } = useBooking();

  /** Keeps the draft's address and time, swaps in this one service. */
  const bookService = (id: ServiceId) => {
    update({ planId: null, services: [id] });
    router.push("/book");
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.lg },
        ]}
        contentInsetAdjustmentBehavior="never"
        indicatorStyle="white"
        style={styles.page}
      >
        <View style={styles.top}>
          <Text accessibilityRole="header" style={styles.display}>
            Services
          </Text>
          <Text style={styles.intro}>
            Book one, or bundle them into a plan.
          </Text>
        </View>

        {services.map((service) => (
          <View key={service.id} style={styles.service}>
            <Image
              accessibilityIgnoresInvertColors
              contentFit="cover"
              source={serviceImages[service.id]}
              style={StyleSheet.absoluteFill}
            />
            <Scrim solidAt={0.98} startAt={0.15} />
            <Text style={styles.serviceName}>{service.name}</Text>
            <Text style={styles.tagline}>{service.tagline}</Text>
            <View style={styles.chips}>
              {service.highlights.map((item) => (
                <Text key={item} style={styles.chip}>
                  {item}
                </Text>
              ))}
            </View>
            <View style={styles.footer}>
              <View>
                <Text style={styles.from}>from</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>
                    {formatDollars(service.startingCents)}
                  </Text>
                  <Text style={styles.per}>/ {service.unit}</Text>
                </View>
              </View>
              <Button
                compact
                icon="arrow.right"
                label={`Book ${service.shortName.toLowerCase()}`}
                onPress={() => bookService(service.id)}
              />
            </View>
          </View>
        ))}

        <View style={styles.plans}>
          <SectionHeader
            subtitle="Lawn prices are for small lots. Larger lots are priced from your address."
            title="Monthly plans"
          />
          {comboPlans.map((plan) => (
            <PlanCard
              key={plan.id}
              onStart={() => {
                update({
                  planId: plan.id,
                  services: [...plan.requiredServices],
                });
                router.push("/book");
              }}
              plan={plan}
            />
          ))}
        </View>
      </ScrollView>
      <TopFade />
    </View>
  );
};
