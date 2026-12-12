import {
  bookingTimeSlots,
  bookingTimeZone,
  getSlotStartHour,
} from "@callcastlecare/api";
import { router } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { ChoiceRow } from "@/components/choice-row";
import { PressScale } from "@/components/press-scale";
import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { getEligiblePlans } from "@/lib/catalog";
import { getUpcomingDays } from "@/lib/dates";
import { BOOKING_STEPS } from "@/screens/book/steps";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  day: {
    alignItems: "center",
    borderColor: colors.line,
    borderRadius: radius.md,
    borderWidth: 2,
    gap: 2,
    paddingVertical: space.md,
    width: 76,
  },
  dayLabel: { ...type.caption, color: colors.inkMuted },
  dayNumber: { ...type.title, color: colors.ink },
  dayScroller: { marginHorizontal: -space.page },
  daySelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  dayTextOn: { color: colors.white },
  days: { gap: space.sm, paddingHorizontal: space.page },
  empty: { ...type.body, color: colors.inkMuted },
  section: { ...type.headline, color: colors.ink, marginTop: space.lg },
});

const currentCentralHour = () =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: bookingTimeZone,
    }).format(new Date())
  );

export const BookWhenStep = () => {
  const { draft, update } = useBooking();
  const days = useMemo(() => getUpcomingDays(), []);
  const isToday = draft.date === days[0]?.value;
  const nowHour = currentCentralHour();
  const slots = bookingTimeSlots.filter(
    (slot) => !isToday || getSlotStartHour(slot) > nowHour
  );
  const hasPlans = getEligiblePlans(draft.services).length > 0;

  return (
    <StepScreen
      continueDisabled={!(draft.date && draft.timeSlot)}
      onContinue={() => router.push(hasPlans ? "/book/plan" : "/book/review")}
      step={3}
      subtitle="Every visit reserves a 2-hour arrival window."
      title="When works best?"
      totalSteps={BOOKING_STEPS}
    >
      <ScrollView
        contentContainerStyle={styles.days}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dayScroller}
      >
        {days.map((day) => {
          const selected = draft.date === day.value;
          return (
            <PressScale
              accessibilityLabel={`${day.label} ${day.day}`}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              haptic
              key={day.value}
              onPress={() => update({ date: day.value, timeSlot: null })}
              style={[styles.day, selected && styles.daySelected]}
            >
              <Text style={[styles.dayLabel, selected && styles.dayTextOn]}>
                {day.label}
              </Text>
              <Text style={[styles.dayNumber, selected && styles.dayTextOn]}>
                {day.day}
              </Text>
            </PressScale>
          );
        })}
      </ScrollView>

      {draft.date ? (
        <>
          <Text style={styles.section}>Arrival window</Text>
          {slots.length === 0 ? (
            <Text style={styles.empty}>
              No windows left today. Pick another day.
            </Text>
          ) : (
            slots.map((slot) => (
              <ChoiceRow
                key={slot}
                onPress={() => update({ timeSlot: slot })}
                selected={draft.timeSlot === slot}
                title={slot}
              />
            ))
          )}
        </>
      ) : null}
    </StepScreen>
  );
};
