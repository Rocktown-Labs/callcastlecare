import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { useBooking } from "@/lib/booking";
import { comboPlans, formatDollars, getService, services } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";
import { logoImage, serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  content: { paddingBottom: 120, paddingHorizontal: space.page },
  display: { ...type.display, color: colors.ink, marginTop: space.xl },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.sm,
  },
  laterChip: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  laterText: { ...type.caption, color: colors.ink, fontWeight: "700" },
  liveChip: {
    alignItems: "center",
    backgroundColor: colors.limeSoft,
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  liveDot: {
    backgroundColor: colors.limeDeep,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  liveText: { ...type.caption, color: colors.limeDeep, fontWeight: "700" },
  logo: { height: 36, width: 120 },
  planCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    gap: space.sm,
    padding: space.lg,
    width: 200,
  },
  planIcon: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  planIcons: { flexDirection: "row", gap: 6, marginBottom: space.xs },
  planName: { ...type.headline, color: colors.ink },
  planPer: { ...type.caption, color: colors.inkMuted },
  planPrice: { ...type.callout, color: colors.ink, fontWeight: "800" },
  planRow: { gap: space.md, paddingHorizontal: space.page },
  planScroller: { marginHorizontal: -space.page },
  promo: {
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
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
  root: { backgroundColor: colors.background },
  search: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderRadius: radius.pill,
    borderWidth: 1,
    boxShadow: "0 6px 20px rgba(8, 12, 22, 0.08)",
    flexDirection: "row",
    gap: space.md,
    marginTop: space.xl,
    paddingLeft: space.xl,
    paddingRight: 8,
    paddingVertical: 8,
  },
  searchText: { ...type.headline, color: colors.inkMuted, flex: 1 },
  sectionTitle: {
    ...type.title,
    color: colors.ink,
    marginBottom: space.md,
    marginTop: space.section,
  },
  serviceImage: {
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    width: "100%",
  },
  serviceName: {
    ...type.callout,
    color: colors.ink,
    fontWeight: "700",
    marginTop: space.sm,
  },
  servicePrice: { ...type.caption, color: colors.inkMuted },
  serviceRow: { flexDirection: "row", gap: space.md },
  serviceTile: { flex: 1 },
});

export const HomeScreen = () => {
  const { reset } = useBooking();

  const startBooking = (start?: { services: ServiceId[] }) => {
    reset(start);
    router.push(start ? "/book/where" : "/book");
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      style={styles.root}
    >
      <View style={styles.header}>
        <Image
          accessibilityLabel="CastleCare"
          contentFit="contain"
          source={logoImage}
          style={styles.logo}
        />
        <View style={styles.liveChip}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Now serving Arkansas</Text>
        </View>
      </View>

      <Text accessibilityRole="header" style={styles.display}>
        What can we take off your list?
      </Text>

      <PressScale
        accessibilityHint="Starts a booking"
        accessibilityRole="button"
        haptic
        onPress={() => startBooking()}
        style={styles.search}
      >
        <SymbolView name="magnifyingglass" size={20} tintColor={colors.ink} />
        <Text style={styles.searchText}>Book a service</Text>
        <View style={styles.laterChip}>
          <SymbolView name="calendar" size={15} tintColor={colors.ink} />
          <Text style={styles.laterText}>Schedule</Text>
        </View>
      </PressScale>

      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Services
      </Text>
      <View style={styles.serviceRow}>
        {services.map((service) => (
          <PressScale
            accessibilityLabel={`${service.name}, from ${formatDollars(service.startingCents)} per ${service.unit}`}
            accessibilityRole="button"
            haptic
            key={service.id}
            onPress={() => startBooking({ services: [service.id] })}
            style={styles.serviceTile}
          >
            <Image
              contentFit="cover"
              source={serviceImages[service.id]}
              style={styles.serviceImage}
              transition={150}
            />
            <Text numberOfLines={1} style={styles.serviceName}>
              {service.shortName}
            </Text>
            <Text style={styles.servicePrice}>
              from {formatDollars(service.startingCents)}
            </Text>
          </PressScale>
        ))}
      </View>

      <PressScale
        accessibilityRole="button"
        haptic
        onPress={() => startBooking({ services: ["laundry"] })}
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
              startBooking({ services: [...plan.requiredServices] })
            }
            style={styles.planCard}
          >
            <View style={styles.planIcons}>
              {plan.requiredServices.map((id) => (
                <View key={id} style={styles.planIcon}>
                  <SymbolView
                    name={getService(id).symbol}
                    size={15}
                    tintColor={colors.ink}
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
