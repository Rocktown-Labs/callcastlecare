import { router, useFocusEffect } from "expo-router";
import { Stack } from "expo-router/stack";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { BookingCard } from "@/components/booking-card";
import { useBooking } from "@/lib/booking";
import { getStepAfterDetails } from "@/lib/booking-flow";
import { night, space } from "@/theme";

const styles = StyleSheet.create({
  content: { padding: space.page, paddingBottom: space.section },
  root: { backgroundColor: night.background, flex: 1 },
});

/** The booking sheet opens on the same card as Home and the web hero. */
export const BookDetailsStep = () => {
  const { draft } = useBooking();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, [])
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: night.background },
          headerTintColor: night.text,
        }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        indicatorStyle="white"
        keyboardShouldPersistTaps="handled"
        style={styles.root}
      >
        <BookingCard
          onSubmit={() => router.push(getStepAfterDetails(draft.services))}
        />
      </ScrollView>
    </>
  );
};
