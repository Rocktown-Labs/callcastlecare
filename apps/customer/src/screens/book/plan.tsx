import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { getBookingSteps, getStepNumber } from "@/lib/booking-flow";
import { formatDollars, getEligiblePlans } from "@/lib/catalog";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    height: 24,
    justifyContent: "center",
    position: "absolute",
    right: -8,
    top: -8,
    width: 24,
  },
  card: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 2,
    gap: space.md,
    padding: space.xl,
  },
  cardHeader: {
    flexDirection: "row",
    gap: space.md,
    justifyContent: "space-between",
  },
  cardSelected: { backgroundColor: colors.limeGlow, borderColor: colors.lime },
  description: { ...type.callout, color: colors.textMuted, marginTop: 2 },
  footnote: { ...type.caption, color: colors.textSubtle },
  include: { alignItems: "center", flexDirection: "row", gap: space.sm },
  includeLabel: { ...type.callout, color: colors.text },
  includes: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: space.sm,
    paddingTop: space.md,
  },
  name: { ...type.headline, color: colors.text },
  per: { ...type.caption, color: colors.textSubtle },
  price: { ...type.title, color: colors.text, fontVariant: ["tabular-nums"] },
  priceBlock: { alignItems: "flex-end" },
  quantity: {
    ...type.caption,
    backgroundColor: colors.limeGlow,
    borderRadius: 6,
    color: colors.lime,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  radio: {
    alignItems: "center",
    borderColor: colors.lineStrong,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  radioOn: { backgroundColor: colors.lime, borderColor: colors.lime },
  titleBlock: { flex: 1 },
});

const Selected = ({ on }: { on: boolean }) => (
  <View style={[styles.radio, on && styles.radioOn]}>
    {on ? (
      <SymbolView
        name="checkmark"
        size={12}
        tintColor={colors.limeInk}
        weight="bold"
      />
    ) : null}
  </View>
);

export const BookPlanStep = () => {
  const { draft, update } = useBooking();
  const plans = getEligiblePlans(draft.services);

  return (
    <StepScreen
      onContinue={() => router.push("/book/review")}
      step={getStepNumber(draft.services, "plan")}
      subtitle="Book once, or let it repeat every month."
      title="Make it a plan?"
      totalSteps={getBookingSteps(draft.services).length}
    >
      <PressScale
        accessibilityRole="radio"
        accessibilityState={{ selected: draft.planId === null }}
        haptic
        onPress={() => update({ planId: null })}
        style={[styles.card, draft.planId === null && styles.cardSelected]}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.name}>Just this visit</Text>
          <Selected on={draft.planId === null} />
        </View>
        <Text style={styles.description}>
          Pay for this appointment only. Add a plan anytime.
        </Text>
      </PressScale>

      {plans.map((plan) => {
        const selected = draft.planId === plan.id;
        return (
          <PressScale
            accessibilityLabel={`${plan.name}, from ${formatDollars(plan.fromCents)} per month`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            haptic
            key={plan.id}
            onPress={() => update({ planId: plan.id })}
            style={[styles.card, selected && styles.cardSelected]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.titleBlock}>
                <Text style={styles.name}>{plan.name}</Text>
                <Text style={styles.description}>{plan.description}</Text>
              </View>
              <View style={styles.priceBlock}>
                <Text style={styles.price}>
                  {formatDollars(plan.fromCents)}
                </Text>
                <Text style={styles.per}>per month</Text>
              </View>
            </View>
            <View style={styles.includes}>
              {plan.includes.map((item) => (
                <View key={item.label} style={styles.include}>
                  <Text style={styles.quantity}>{item.quantity}</Text>
                  <Text style={styles.includeLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
            {selected ? (
              <View style={styles.badge}>
                <SymbolView
                  name="checkmark"
                  size={12}
                  tintColor={colors.limeInk}
                  weight="bold"
                />
              </View>
            ) : null}
          </PressScale>
        );
      })}
      <Text style={styles.footnote}>
        Lawn prices shown are for small lots. Larger lots are priced from your
        address at checkout.
      </Text>
    </StepScreen>
  );
};
