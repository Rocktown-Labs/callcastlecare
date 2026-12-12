import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "@/components/primary-button";
import { useBooking } from "@/lib/booking";
import { colors, space, type } from "@/theme";

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: space.page },
  cta: { alignSelf: "stretch", marginTop: space.xxl },
  display: { ...type.display, color: colors.ink, marginTop: space.sm },
  empty: {
    alignItems: "center",
    flex: 1,
    gap: space.sm,
    justifyContent: "center",
    paddingBottom: 120,
  },
  emptyBody: { ...type.body, color: colors.inkMuted, textAlign: "center" },
  emptyTitle: { ...type.title, color: colors.ink, marginTop: space.md },
  root: { backgroundColor: colors.background },
});

export const ActivityScreen = () => {
  const { reset } = useBooking();

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      style={styles.root}
    >
      <Text accessibilityRole="header" style={styles.display}>
        Activity
      </Text>
      <View style={styles.empty}>
        <SymbolView
          name="calendar.badge.clock"
          size={44}
          tintColor={colors.inkSubtle}
        />
        <Text style={styles.emptyTitle}>No bookings yet</Text>
        <Text style={styles.emptyBody}>
          Your upcoming visits and past jobs will show up here.
        </Text>
        <View style={styles.cta}>
          <PrimaryButton
            label="Book a service"
            onPress={() => {
              reset();
              router.push("/book");
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
};
