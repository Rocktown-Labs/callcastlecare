import { router, useLocalSearchParams } from "expo-router";
import type { Href } from "expo-router";
import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { BookingCard } from "@/components/booking-card";
import { useBooking } from "@/lib/booking";
import { getStepAfterDetails } from "@/lib/booking-flow";
import { colors, space } from "@/theme";

const styles = StyleSheet.create({
  content: { padding: space.page, paddingBottom: space.section },
  root: { backgroundColor: colors.background, flex: 1 },
});

/** The booking sheet opens on the same card as Home and the web hero. */
export const BookDetailsStep = () => {
  const { draft } = useBooking();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const advanced = useRef(false);

  // Home submits straight to the next step. Open details first so the
  // next screen sits on top of it and Back returns to the card.
  useEffect(() => {
    if (next && !advanced.current) {
      advanced.current = true;
      router.push(next as Href);
    }
  }, [next]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      indicatorStyle="white"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      style={styles.root}
    >
      <BookingCard
        onSubmit={() => router.push(getStepAfterDetails(draft.services))}
      />
    </ScrollView>
  );
};
