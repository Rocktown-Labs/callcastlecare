import { router } from "expo-router";

import { BookingFields } from "@/components/booking-fields";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import {
  getBookingSteps,
  getStepAfterDetails,
  isDetailsComplete,
} from "@/lib/booking-flow";

export const BookDetailsStep = () => {
  const { draft } = useBooking();

  return (
    <StepScreen
      continueDisabled={!isDetailsComplete(draft)}
      continueLabel="Start booking"
      onContinue={() => router.push(getStepAfterDetails(draft.services))}
      step={1}
      subtitle="Pick one or more. Bundles unlock monthly plans."
      title="Book a service"
      totalSteps={getBookingSteps(draft.services).length}
    >
      <BookingFields />
    </StepScreen>
  );
};
