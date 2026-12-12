import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { MenuView } from "@expo/ui/community/menu";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { useBooking } from "@/lib/booking";
import {
  BOOKING_WINDOW_DAYS,
  getOpenSlots,
  isDetailsComplete,
} from "@/lib/booking-flow";
import { services } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";
import {
  addDaysToKey,
  fromDateKey,
  getCurrentBookingHour,
  getUpcomingDays,
  toDateKey,
} from "@/lib/dates";
import { colors, radius, space, type } from "@/theme";

/** Dark surface tokens, matching the web hero card. */
const card = {
  border: "rgba(255, 255, 255, 0.10)",
  field: "rgba(255, 255, 255, 0.05)",
  hint: "rgba(255, 255, 255, 0.45)",
  label: "rgba(255, 255, 255, 0.60)",
  placeholder: "rgba(255, 255, 255, 0.40)",
} as const;

/** Outline glyphs, like the web tiles; filled once selected. */
const tileSymbols: Record<ServiceId, { off: SFSymbol; on: SFSymbol }> = {
  laundry: { off: "tshirt", on: "tshirt.fill" },
  lawncare: { off: "leaf", on: "leaf.fill" },
  "window-washing": { off: "square.grid.2x2", on: "square.grid.2x2.fill" },
};

const FIELD_HEIGHT = 52;

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.lime,
    borderCurve: "continuous",
    borderRadius: radius.md,
    height: 54,
    justifyContent: "center",
    marginTop: space.xxl,
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { ...type.headline, color: colors.ink, fontWeight: "800" },
  container: {
    backgroundColor: colors.ink,
    borderColor: card.border,
    borderCurve: "continuous",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.page,
  },
  datePicker: { flex: 1 },
  field: {
    alignItems: "center",
    backgroundColor: card.field,
    borderColor: card.border,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: space.md,
    height: FIELD_HEIGHT,
    paddingHorizontal: space.lg,
  },
  fieldText: { ...type.body, color: colors.white, flex: 1 },
  fieldTextMuted: { color: card.placeholder },
  hint: {
    ...type.caption,
    color: card.hint,
    marginTop: space.md,
  },
  input: { ...type.body, color: colors.white, flex: 1, height: FIELD_HEIGHT },
  label: {
    ...type.caption,
    color: card.label,
    marginBottom: space.sm,
    marginTop: space.lg,
  },
  /** The native menu host under-reports height, so the row reserves it. */
  menuRow: { height: FIELD_HEIGHT },
  tile: {
    alignItems: "center",
    backgroundColor: card.field,
    borderColor: card.border,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    gap: space.sm,
    justifyContent: "center",
    paddingHorizontal: space.xs,
    paddingVertical: space.lg,
  },
  tileLabel: {
    ...type.caption,
    color: card.label,
    fontSize: 14,
    textAlign: "center",
  },
  tileLabelOn: { color: colors.white, fontWeight: "700" },
  tileOn: {
    backgroundColor: "rgba(163, 230, 53, 0.10)",
    borderColor: colors.lime,
  },
  tiles: { flexDirection: "row", gap: space.sm },
  title: { ...type.headline, color: colors.white, fontSize: 19 },
});

const FieldIcon = ({ name }: { name: SFSymbol }) => (
  <SymbolView name={name} size={18} tintColor={card.label} />
);

const Label = ({ children }: { children: ReactNode }) => (
  <Text style={styles.label}>{children}</Text>
);

interface BookingCardProps {
  onSubmit: () => void;
}

/**
 * The "Book a service" card from the web hero: services, address, date
 * and time on one surface, then Get quote.
 */
export const BookingCard = ({ onSubmit }: BookingCardProps) => {
  const { draft, toggleService, update } = useBooking();
  const currentHour = getCurrentBookingHour();
  const todayKey = getUpcomingDays()[0]?.value ?? toDateKey(new Date());
  const slots = getOpenSlots({
    currentHour,
    isToday: draft.date === todayKey,
  });
  const ready = isDetailsComplete(draft);
  // The native menu sizes to its content, so give the trigger the row width.
  const [rowWidth, setRowWidth] = useState(0);

  const chooseDate = (date: Date) => {
    const key = toDateKey(date);
    const stillOpen =
      draft.timeSlot !== null &&
      getOpenSlots({ currentHour, isToday: key === todayKey }).includes(
        draft.timeSlot
      );
    update({ date: key, timeSlot: stillOpen ? draft.timeSlot : null });
  };

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Book a service
      </Text>

      <Label>Services</Label>
      <View style={styles.tiles}>
        {services.map((service) => {
          const selected = draft.services.includes(service.id);
          const symbol = tileSymbols[service.id];
          return (
            <PressScale
              accessibilityLabel={service.name}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              haptic
              key={service.id}
              onPress={() => toggleService(service.id)}
              style={[styles.tile, selected && styles.tileOn]}
            >
              <SymbolView
                name={selected ? symbol.on : symbol.off}
                size={22}
                tintColor={selected ? colors.lime : colors.white}
              />
              <Text
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                numberOfLines={1}
                style={[styles.tileLabel, selected && styles.tileLabelOn]}
              >
                {service.name}
              </Text>
            </PressScale>
          );
        })}
      </View>

      <Label>Address</Label>
      <View style={styles.field}>
        <FieldIcon name="mappin.and.ellipse" />
        <TextInput
          accessibilityLabel="Service address"
          autoComplete="street-address"
          autoCorrect={false}
          enterKeyHint="done"
          keyboardAppearance="dark"
          onChangeText={(address) => update({ address })}
          placeholder="123 Main St, Little Rock, AR"
          placeholderTextColor={card.placeholder}
          selectionColor={colors.lime}
          style={styles.input}
          textContentType="fullStreetAddress"
          value={draft.address}
        />
      </View>

      <Label>Date</Label>
      <View style={styles.field}>
        <FieldIcon name="calendar" />
        <View style={styles.datePicker}>
          <DateTimePicker
            accentColor={colors.lime}
            display="compact"
            maximumDate={fromDateKey(
              addDaysToKey(todayKey, BOOKING_WINDOW_DAYS)
            )}
            minimumDate={fromDateKey(todayKey)}
            mode="date"
            onValueChange={(_, date) => chooseDate(date)}
            themeVariant="dark"
            value={fromDateKey(draft.date || todayKey)}
          />
        </View>
      </View>

      <Label>Time</Label>
      <View
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
        style={styles.menuRow}
      >
        <MenuView
          actions={slots.map((slot) => ({
            id: slot,
            state: draft.timeSlot === slot ? "on" : "off",
            title: slot,
          }))}
          colorScheme="dark"
          onPressAction={({ nativeEvent }) => {
            const slot = slots.find((item) => item === nativeEvent.event);
            if (slot) {
              update({ timeSlot: slot });
            }
          }}
          title="2-hour arrival window"
        >
          <View
            accessibilityLabel={`Time, ${draft.timeSlot ?? "not chosen"}`}
            accessibilityRole="button"
            style={[styles.field, rowWidth > 0 && { width: rowWidth }]}
          >
            <FieldIcon name="clock" />
            <Text
              style={[
                styles.fieldText,
                !draft.timeSlot && styles.fieldTextMuted,
              ]}
            >
              {draft.timeSlot ??
                (slots.length > 0 ? "Choose a time" : "No times left today")}
            </Text>
            <SymbolView
              name="chevron.down"
              size={14}
              tintColor={colors.lime}
              weight="semibold"
            />
          </View>
        </MenuView>
      </View>

      <PressScale
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        haptic
        onPress={onSubmit}
        style={[styles.button, !ready && styles.buttonDisabled]}
      >
        <Text style={styles.buttonText}>Get quote</Text>
      </PressScale>
      <Text style={styles.hint}>
        Pick services now. We will guide the exact details next.
      </Text>
    </View>
  );
};
