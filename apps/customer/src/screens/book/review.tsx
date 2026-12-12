import { STANDARD_DEPOSIT_CENTS } from "@callcastlecare/api";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { comboPlans, formatDollars, getService } from "@/lib/catalog";
import { buildCheckoutUrl } from "@/lib/checkout-url";
import { formatDayLabel } from "@/lib/dates";
import { BOOKING_STEPS } from "@/screens/book/steps";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  edit: { ...type.callout, color: colors.limeDeep, fontWeight: "700" },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  note: {
    alignItems: "flex-start",
    backgroundColor: colors.limeSoft,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  noteText: { ...type.caption, color: colors.ink, flex: 1, lineHeight: 19 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  rowLabel: { ...type.caption, color: colors.inkMuted },
  rowText: { flex: 1 },
  rowValue: { ...type.callout, color: colors.ink, marginTop: 2 },
});

interface SummaryRowProps {
  label: string;
  onEdit: () => void;
  symbol: SFSymbol;
  value: string;
}

const SummaryRow = ({ label, onEdit, symbol, value }: SummaryRowProps) => (
  <PressScale
    accessibilityHint={`Edit ${label.toLowerCase()}`}
    accessibilityLabel={`${label}: ${value}`}
    accessibilityRole="button"
    onPress={onEdit}
    style={styles.row}
  >
    <SymbolView name={symbol} size={20} tintColor={colors.ink} />
    <View style={styles.rowText}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
    <Text style={styles.edit}>Edit</Text>
  </PressScale>
);

export const BookReviewStep = () => {
  const { draft } = useBooking();
  const plan = comboPlans.find((item) => item.id === draft.planId);
  const serviceNames = draft.services.map((id) => getService(id).name);

  const openCheckout = async () => {
    await WebBrowser.openBrowserAsync(buildCheckoutUrl(draft), {
      controlsColor: colors.ink,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    });
  };

  return (
    <StepScreen
      continueLabel="Continue to secure checkout"
      onContinue={() => void openCheckout()}
      step={5}
      subtitle="Check the details, then finish on our secure checkout."
      title="Review your booking"
      totalSteps={BOOKING_STEPS}
    >
      <View style={styles.group}>
        <SummaryRow
          label="Services"
          onEdit={() => router.navigate("/book")}
          symbol="sparkles"
          value={serviceNames.join(", ")}
        />
        <SummaryRow
          label="Address"
          onEdit={() => router.navigate("/book/where")}
          symbol="mappin.and.ellipse"
          value={draft.address.trim()}
        />
        <SummaryRow
          label="Arrival"
          onEdit={() => router.navigate("/book/when")}
          symbol="clock"
          value={`${formatDayLabel(draft.date)}, ${draft.timeSlot ?? ""}`}
        />
        <SummaryRow
          label="Plan"
          onEdit={() => router.navigate("/book/plan")}
          symbol="repeat"
          value={
            plan
              ? `${plan.name}, from ${formatDollars(plan.fromCents)}/mo`
              : "Just this visit"
          }
        />
      </View>

      <View style={styles.note}>
        <SymbolView name="lock.fill" size={16} tintColor={colors.limeDeep} />
        <Text style={styles.noteText}>
          {plan
            ? "Your plan starts at checkout, where you confirm the monthly price for your lot and add contact details."
            : `A ${formatDollars(STANDARD_DEPOSIT_CENTS)} deposit reserves your window. At checkout you add contact details and pick how to pay the rest.`}
        </Text>
      </View>
    </StepScreen>
  );
};
