import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { StepScreen } from "@/components/step-screen";
import { useBooking } from "@/lib/booking";
import { BOOKING_STEPS, MIN_ADDRESS_LENGTH } from "@/screens/book/steps";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  field: {
    alignItems: "center",
    borderColor: colors.ink,
    borderRadius: radius.md,
    borderWidth: 2,
    flexDirection: "row",
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  hint: { ...type.caption, color: colors.inkMuted },
  input: {
    ...type.headline,
    color: colors.ink,
    flex: 1,
    minHeight: 60,
  },
});

export const BookWhereStep = () => {
  const { draft, update } = useBooking();
  const isValid = draft.address.trim().length >= MIN_ADDRESS_LENGTH;

  return (
    <StepScreen
      continueDisabled={!isValid}
      onContinue={() => router.push("/book/when")}
      step={2}
      subtitle="We confirm coverage and pricing for this address."
      title="Where should we come?"
      totalSteps={BOOKING_STEPS}
    >
      <View style={styles.field}>
        <SymbolView
          name="mappin.and.ellipse"
          size={22}
          tintColor={colors.ink}
        />
        <TextInput
          accessibilityLabel="Service address"
          autoComplete="street-address"
          autoCorrect={false}
          autoFocus
          enterKeyHint="next"
          onChangeText={(address) => update({ address })}
          onSubmitEditing={() => {
            if (isValid) {
              router.push("/book/when");
            }
          }}
          placeholder="Street address, city"
          placeholderTextColor={colors.inkSubtle}
          returnKeyType="next"
          style={styles.input}
          textContentType="fullStreetAddress"
          value={draft.address}
        />
      </View>
      <Text style={styles.hint}>
        Lawn care is priced by lot size, which we look up from this address.
      </Text>
    </StepScreen>
  );
};
