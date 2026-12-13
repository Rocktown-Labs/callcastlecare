import { router } from "expo-router";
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
