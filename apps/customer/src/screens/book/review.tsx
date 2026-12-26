import { STANDARD_DEPOSIT_CENTS } from "@callcastlecare/api";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, Text, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { getBookingSteps, getStepNumber } from "@/lib/booking-flow";
import {
  comboPlans,
  getEligiblePlans,
  formatDollars,
  getService,
} from "@/lib/catalog";
import { buildCheckoutUrl } from "@/lib/checkout-url";
import { formatDayLabel } from "@/lib/dates";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  edit: { ...type.callout, color: colors.lime, fontWeight: "700" },
  group: {
    backgroundColor: colors.raised,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  note: {
    alignItems: "flex-start",
    backgroundColor: colors.limeGlow,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  noteText: { ...type.callout, color: colors.text, flex: 1, lineHeight: 21 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: space.md,
    padding: space.lg,
  },
  rowLabel: { ...type.caption, color: colors.textSubtle },
  rowText: { flex: 1 },
  rowValue: { ...type.callout, color: colors.text, marginTop: 2 },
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
    <SymbolView name={symbol} size={20} tintColor={colors.lime} />
    <View style={styles.rowText}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
    <Text style={styles.edit}>Edit</Text>
  </PressScale>
);

/** Services, address and arrival all live on the details card. */
const editDetails = () => router.dismissTo("/book");

export const BookReviewStep = () => {
  const { draft } = useBooking();
  const plan = comboPlans.find((item) => item.id === draft.planId);
  const serviceNames = draft.services.map((id) => getService(id).name);
  const hasPlans = getEligiblePlans(draft.services).length > 0;

  const openCheckout = async () => {
    await WebBrowser.openBrowserAsync(buildCheckoutUrl(draft), {
      controlsColor: colors.lime,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    });
  };

  return (
    <StepScreen
      continueLabel="Continue to secure checkout"
      onContinue={() => void openCheckout()}
      step={getStepNumber(draft.services, "review")}
      subtitle="Check the details, then finish on our secure checkout."
      title="Review your booking"
      totalSteps={getBookingSteps(draft.services).length}
    >
      <View style={styles.group}>
        <SummaryRow
          label="Services"
          onEdit={editDetails}
          symbol="sparkles"
          value={serviceNames.join(", ")}
        />
        <SummaryRow
          label="Address"
          onEdit={editDetails}
          symbol="mappin.and.ellipse"
          value={draft.address.trim()}
        />
        <SummaryRow
          label="Arrival"
          onEdit={editDetails}
          symbol="clock"
          value={`${formatDayLabel(draft.date)}, ${draft.timeSlot ?? ""}`}
        />
        {hasPlans ? (
          <SummaryRow
            label="Plan"
            onEdit={() => router.dismissTo("/book/plan")}
            symbol="repeat"
            value={
              plan
                ? `${plan.name}, from ${formatDollars(plan.fromCents)}/mo`
                : "Just this visit"
            }
          />
        ) : null}
      </View>

      <View style={styles.note}>
        <SymbolView name="lock.fill" size={16} tintColor={colors.lime} />
        <Text style={styles.noteText}>
          {plan
            ? "Your plan starts at checkout, where you confirm the monthly price for your lot and add contact details."
            : `A ${formatDollars(STANDARD_DEPOSIT_CENTS)} deposit reserves your window. At checkout you add contact details and pick how to pay the rest.`}
        </Text>
      </View>
    </StepScreen>
  );
};
