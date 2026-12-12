import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { BookingCard } from "@/components/booking-card";
import { PressScale } from "@/components/press-scale";
import { useBooking } from "@/lib/booking";
import { getStepAfterDetails } from "@/lib/booking-flow";
import { comboPlans, formatDollars, getService } from "@/lib/catalog";
import { logoImage, serviceImages } from "@/lib/images";
import { colors, night, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  cardWrap: { marginTop: space.section },
  content: { paddingBottom: 120, paddingHorizontal: space.page },
  display: { ...type.display, color: night.text, marginTop: space.xl },
  displayAccent: { color: colors.lime },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.sm,
  },
  logo: { height: 36, width: 120 },
  planCard: {
    backgroundColor: night.field,
    borderColor: night.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.sm,
    padding: space.lg,
    width: 200,
  },
  planIcon: {
    alignItems: "center",
    backgroundColor: night.fieldPressed,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  planIcons: { flexDirection: "row", gap: 6, marginBottom: space.xs },
  planName: { ...type.headline, color: night.text },
  planPer: { ...type.caption, color: night.textSubtle },
  planPrice: { ...type.callout, color: colors.lime, fontWeight: "800" },
  planRow: { gap: space.md, paddingHorizontal: space.page },
  planScroller: { marginHorizontal: -space.page },
  promo: {
    backgroundColor: night.raised,
    borderColor: night.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: space.section,
    overflow: "hidden",
  },
  promoButton: {
    alignSelf: "flex-start",
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    marginTop: space.lg,
    paddingHorizontal: space.lg,
    paddingVertical: 10,
  },
  promoButtonText: { ...type.callout, color: colors.ink, fontWeight: "800" },
  promoEyebrow: { ...type.caption, color: colors.lime, fontWeight: "700" },
  promoImage: { width: 130 },
  promoText: { flex: 1, padding: space.xl },
  promoTitle: { ...type.title, color: colors.white, marginTop: space.xs },
  root: { backgroundColor: night.background },
  sectionTitle: {
    ...type.title,
    color: night.text,
    marginBottom: space.md,
    marginTop: space.section,
  },
});

export const HomeScreen = () => {
  const { draft, update } = useBooking();
  const scrollRef = useRef<ScrollView>(null);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, [])
  );

  /** Promos and plans fill the card instead of starting their own flow. */
  const prefill = (patch: Partial<typeof draft>) => {
    update(patch);
    scrollRef.current?.scrollTo({ animated: true, y: 0 });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      indicatorStyle="white"
      keyboardShouldPersistTaps="handled"
      ref={scrollRef}
      style={styles.root}
    >
      <View style={styles.header}>
        <Image
          accessibilityLabel="CastleCare"
          contentFit="contain"
          source={logoImage}
          style={styles.logo}
        />
      </View>

      <Text accessibilityRole="header" style={styles.display}>
        What can we take off{" "}
        <Text style={styles.displayAccent}>your list?</Text>
      </Text>

      <View style={styles.cardWrap}>
        <BookingCard
          onSubmit={() => router.push(getStepAfterDetails(draft.services))}
        />
      </View>

      <PressScale
        accessibilityRole="button"
        haptic
        onPress={() => prefill({ planId: null, services: ["laundry"] })}
        style={styles.promo}
      >
        <View style={styles.promoText}>
          <Text style={styles.promoEyebrow}>Laundry pickup</Text>
          <Text style={styles.promoTitle}>Same-day wash & fold</Text>
          <View style={styles.promoButton}>
            <Text style={styles.promoButtonText}>Book laundry</Text>
          </View>
        </View>
        <Image
          contentFit="cover"
          source={serviceImages.laundry}
          style={styles.promoImage}
        />
      </PressScale>

      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Monthly plans
      </Text>
      <ScrollView
        contentContainerStyle={styles.planRow}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.planScroller}
      >
        {comboPlans.map((plan) => (
          <PressScale
            accessibilityLabel={`${plan.name}, from ${formatDollars(plan.fromCents)} a month`}
            accessibilityRole="button"
            haptic
            key={plan.id}
            onPress={() =>
              prefill({ planId: plan.id, services: [...plan.requiredServices] })
            }
            style={styles.planCard}
          >
            <View style={styles.planIcons}>
              {plan.requiredServices.map((id) => (
                <View key={id} style={styles.planIcon}>
                  <SymbolView
                    name={getService(id).symbol}
                    size={15}
                    tintColor={night.text}
                  />
                </View>
              ))}
            </View>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planPrice}>
              from {formatDollars(plan.fromCents)}
              <Text style={styles.planPer}>/mo</Text>
            </Text>
          </PressScale>
        ))}
      </ScrollView>
    </ScrollView>
  );
};
