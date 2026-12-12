import { router } from "expo-router";

import { ChoiceRow } from "@/components/choice-row";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { formatDollars, services } from "@/lib/catalog";
import { BOOKING_STEPS } from "@/screens/book/steps";

export const BookServicesStep = () => {
  const { draft, toggleService } = useBooking();

  return (
    <StepScreen
      continueDisabled={draft.services.length === 0}
      onContinue={() => router.push("/book/where")}
      step={1}
      subtitle="Pick one or more. Bundles unlock monthly plans."
      title="What do you need?"
      totalSteps={BOOKING_STEPS}
    >
      {services.map((service) => (
        <ChoiceRow
          detail={`${service.tagline} · from ${formatDollars(service.startingCents)}/${service.unit}`}
          key={service.id}
          multi
          onPress={() => toggleService(service.id)}
          selected={draft.services.includes(service.id)}
          symbol={service.symbol}
          title={service.name}
        />
      ))}
    </StepScreen>
  );
};
