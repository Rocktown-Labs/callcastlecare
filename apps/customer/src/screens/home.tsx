import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useRef } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BookingCard } from "@/components/booking-card";
import { Button } from "@/components/button";
import { PlanCard } from "@/components/plan-card";
import { Scrim } from "@/components/scrim";
import { SectionHeader } from "@/components/section-header";
import { TopFade } from "@/components/top-fade";
import { useBooking } from "@/lib/booking";
import type { BookingDraft } from "@/lib/booking";
import { getStepAfterDetails } from "@/lib/booking-flow";
import { comboPlans } from "@/lib/catalog";
import { heroImage, logoImage, serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const HERO_HEIGHT = 440;
const CARD_OVERLAP = 56;
const PLAN_GAP = space.md;
/** How much of the next plan peeks in, so the rail reads as scrollable. */
const PLAN_PEEK = 28;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.xl,
    borderWidth: 1,
    boxShadow: "0 24px 48px rgba(0, 0, 0, 0.45)",
    marginHorizontal: space.page,
    marginTop: -CARD_OVERLAP,
    padding: space.xl,
  },
  content: { paddingBottom: 140 },
  eyebrow: { ...type.eyebrow, color: colors.lime },
  hero: { height: HERO_HEIGHT, justifyContent: "space-between" },
  heroAccent: { color: colors.lime },
  heroCopy: {
    gap: space.sm,
    paddingBottom: CARD_OVERLAP + space.xl,
    paddingHorizontal: space.page,
  },
  heroSub: { ...type.body, color: colors.textMuted, maxWidth: 320 },
  heroTitle: { ...type.hero, color: colors.text },
  logo: { height: 30, width: 76 },
  logoPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.scrimSoft,
    borderColor: colors.line,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginLeft: space.page,
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  page: { backgroundColor: colors.background },
  planRail: { gap: PLAN_GAP, paddingHorizontal: space.page },
  plans: { marginTop: space.section },
  promo: {
    borderCurve: "continuous",
    borderRadius: radius.xl,
    height: 260,
    justifyContent: "flex-end",
    overflow: "hidden",
    padding: space.xl,
  },
  promoBody: { ...type.callout, color: colors.textMuted, marginTop: 6 },
  promoButton: { alignSelf: "flex-start", marginTop: space.lg },
  promoTitle: { ...type.title, color: colors.text, marginTop: space.sm },
  screen: { backgroundColor: colors.background, flex: 1 },
  section: { marginTop: space.section, paddingHorizontal: space.page },
  sectionHeaderPad: { paddingHorizontal: space.page },
  step: { flexDirection: "row", gap: space.lg },
  stepBody: { ...type.callout, color: colors.textMuted, marginTop: 2 },
  stepIcon: {
    alignItems: "center",
    backgroundColor: colors.limeGlow,
    borderRadius: radius.pill,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  stepLine: {
    backgroundColor: colors.line,
    flex: 1,
    marginVertical: 6,
    width: 2,
  },
  stepRail: { alignItems: "center" },
  stepText: { flex: 1, paddingBottom: space.xl },
  stepTitle: { ...type.headline, color: colors.text, marginTop: 9 },
  trust: {
    flexDirection: "row",
    marginTop: space.xl,
    paddingHorizontal: space.page,
  },
  trustItem: { alignItems: "center", flex: 1, gap: 6 },
  trustLabel: {
    ...type.caption,
    color: colors.textMuted,
    textAlign: "center",
  },
});

const trustPoints: { label: string; symbol: SFSymbol }[] = [
  { label: "2-hour arrival\nwindows", symbol: "clock.badge.checkmark" },
  { label: "Same-day\nwash & fold", symbol: "tshirt" },
  { label: "Before & after\nphotos", symbol: "camera" },
];

const visitSteps: { body: string; symbol: SFSymbol; title: string }[] = [
  {
    body: "Pick services, your address and a 2-hour window.",
    symbol: "hand.tap",
    title: "Book in a minute",
  },
  {
    body: "A CastleCare pro accepts the job, and Activity shows it.",
    symbol: "person.badge.shield.checkmark",
    title: "Your pro is confirmed",
  },
  {
    body: "They arrive in your window and take care of it.",
    symbol: "house",
    title: "We show up and get to work",
  },
  {
    body: "Before and after photos land in Activity. Book again in two taps.",
    symbol: "camera",
    title: "Done, with proof",
  },
];

export const HomeScreen = () => {
  const { draft, update } = useBooking();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const planWidth = width - space.page * 2 - PLAN_PEEK;

  /** The laundry promo fills the booking card and scrolls back up to it. */
  const prefill = (patch: Partial<BookingDraft>) => {
    update(patch);
    scrollRef.current?.scrollTo({ animated: true, y: 0 });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
        indicatorStyle="white"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ref={scrollRef}
        style={styles.page}
      >
        <View style={styles.hero}>
          <Image
            accessibilityIgnoresInvertColors
            contentFit="cover"
            source={heroImage}
            style={StyleSheet.absoluteFill}
          />
          <Scrim solidAt={0.96} startAt={0.12} />
          <BlurView
            intensity={40}
            style={[styles.logoPill, { marginTop: insets.top + space.sm }]}
            tint="dark"
          >
            <Image
              accessibilityLabel="CastleCare"
              contentFit="contain"
              source={logoImage}
              style={styles.logo}
            />
          </BlurView>
          <View style={styles.heroCopy}>
            <Text style={styles.eyebrow}>Home services, on demand</Text>
            <Text accessibilityRole="header" style={styles.heroTitle}>
              What can we take off{" "}
              <Text style={styles.heroAccent}>your list?</Text>
            </Text>
            <Text style={styles.heroSub}>
              Lawn care, same-day wash & fold, window and pressure washing.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <BookingCard
            onSubmit={() =>
              // Open the booking sheet on details so Back lands there.
              router.push({
                params: { next: getStepAfterDetails(draft.services) },
                pathname: "/book",
              })
            }
          />
        </View>

        <View style={styles.trust}>
          {trustPoints.map((point) => (
            <View key={point.label} style={styles.trustItem}>
              <SymbolView
                name={point.symbol}
                size={20}
                tintColor={colors.lime}
              />
              <Text style={styles.trustLabel}>{point.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.promo}>
            <Image
              accessibilityIgnoresInvertColors
              contentFit="cover"
              source={serviceImages.laundry}
              style={StyleSheet.absoluteFill}
            />
            <Scrim solidAt={0.82} startAt={0} />
            <Text style={styles.eyebrow}>Laundry pickup</Text>
            <Text style={styles.promoTitle}>Same-day wash & fold</Text>
            <Text style={styles.promoBody}>
              We pick it up, wash it, fold it and bring it back the same day.
            </Text>
            <View style={styles.promoButton}>
              <Button
                compact
                icon="arrow.right"
                label="Book laundry"
                onPress={() => prefill({ planId: null, services: ["laundry"] })}
              />
            </View>
          </View>
        </View>

        <View style={styles.plans}>
          <View style={styles.sectionHeaderPad}>
            <SectionHeader
              actionLabel="See all"
              onAction={() => router.navigate("/services")}
              subtitle="Two or three services on a set schedule."
              title="Monthly plans"
            />
          </View>
          <ScrollView
            contentContainerStyle={styles.planRail}
            decelerationRate="fast"
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToAlignment="start"
            snapToInterval={planWidth + PLAN_GAP}
          >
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
                width={planWidth}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <SectionHeader title="How a visit works" />
          {visitSteps.map((step, index) => (
            <View key={step.title} style={styles.step}>
              <View style={styles.stepRail}>
                <View style={styles.stepIcon}>
                  <SymbolView
                    name={step.symbol}
                    size={18}
                    tintColor={colors.lime}
                  />
                </View>
                {index < visitSteps.length - 1 ? (
                  <View style={styles.stepLine} />
                ) : null}
              </View>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepBody}>{step.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <TopFade />
    </View>
  );
};
