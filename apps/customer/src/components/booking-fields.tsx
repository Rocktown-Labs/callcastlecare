import { bookingTimeZone } from "@callcastlecare/api";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { useBooking } from "@/lib/booking";
import { formatSlotChip, getOpenSlots } from "@/lib/booking-flow";
import { formatDollars, services } from "@/lib/catalog";
import { getUpcomingDays } from "@/lib/dates";
import { serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const styles = StyleSheet.create({
  address: { ...type.body, color: colors.ink, flex: 1, paddingVertical: 14 },
  addressField: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  check: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 26,
    justifyContent: "center",
    position: "absolute",
    right: 6,
    top: 6,
    width: 26,
  },
  chip: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    justifyContent: "center",
    paddingHorizontal: space.lg,
    paddingVertical: 10,
  },
  chipOn: { backgroundColor: colors.ink },
  chipRow: { gap: space.sm, paddingHorizontal: space.page },
  chipScroller: { marginHorizontal: -space.page },
  chipText: { ...type.callout, color: colors.ink, fontWeight: "700" },
  chipTextOn: { color: colors.white },
  dayChip: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    gap: 1,
    paddingVertical: 10,
    width: 64,
  },
  dayLabel: { ...type.caption, color: colors.inkMuted },
  dayNumber: { ...type.headline, color: colors.ink },
  empty: { ...type.callout, color: colors.inkMuted },
  label: {
    ...type.caption,
    color: colors.inkMuted,
    letterSpacing: 0.6,
    marginBottom: space.sm,
    marginTop: space.xl,
    textTransform: "uppercase",
  },
  serviceImage: {
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    width: "100%",
  },
  serviceImageOn: { borderColor: colors.ink, borderWidth: 3 },
  serviceName: {
    ...type.callout,
    color: colors.ink,
    fontWeight: "700",
    marginTop: space.sm,
  },
  servicePrice: { ...type.caption, color: colors.inkMuted },
  serviceRow: { flexDirection: "row", gap: space.md },
  serviceTile: { flex: 1 },
});

const currentCentralHour = () =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: bookingTimeZone,
    }).format(new Date())
  );

interface BookingFieldsProps {
  /** Focus the address field on mount, for the booking sheet. */
  autoFocusAddress?: boolean;
}

/**
 * Everything the web hero collects before checkout: services, address,
 * day and 2-hour window, on one surface.
 */
export const BookingFields = ({ autoFocusAddress }: BookingFieldsProps) => {
  const { draft, toggleService, update } = useBooking();
  const days = useMemo(() => getUpcomingDays(), []);
  const slots = getOpenSlots({
    currentHour: currentCentralHour(),
    isToday: draft.date === days[0]?.value,
  });

  return (
    <View>
      <Text style={styles.label}>Services</Text>
      <View style={styles.serviceRow}>
        {services.map((service) => {
          const selected = draft.services.includes(service.id);
          return (
            <PressScale
              accessibilityLabel={`${service.name}, from ${formatDollars(service.startingCents)} per ${service.unit}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              haptic
              key={service.id}
              onPress={() => toggleService(service.id)}
              style={styles.serviceTile}
            >
              <View>
                <Image
                  contentFit="cover"
                  source={serviceImages[service.id]}
                  style={[
                    styles.serviceImage,
                    selected && styles.serviceImageOn,
                  ]}
                  transition={150}
                />
                {selected ? (
                  <View style={styles.check}>
                    <SymbolView
                      name="checkmark"
                      size={12}
                      tintColor={colors.lime}
                      weight="bold"
                    />
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} style={styles.serviceName}>
                {service.shortName}
              </Text>
              <Text style={styles.servicePrice}>
                from {formatDollars(service.startingCents)}
              </Text>
            </PressScale>
          );
        })}
      </View>

      <Text style={styles.label}>Address</Text>
      <View style={styles.addressField}>
        <SymbolView
          name="mappin.and.ellipse"
          size={20}
          tintColor={colors.ink}
        />
        <TextInput
          accessibilityLabel="Service address"
          autoComplete="street-address"
          autoCorrect={false}
          autoFocus={autoFocusAddress}
          enterKeyHint="done"
          onChangeText={(address) => update({ address })}
          placeholder="Street address, city"
          placeholderTextColor={colors.inkMuted}
          style={styles.address}
          textContentType="fullStreetAddress"
          value={draft.address}
        />
      </View>

      <Text style={styles.label}>Day</Text>
      <ScrollView
        contentContainerStyle={styles.chipRow}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroller}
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
              onPress={() => {
                const stillOpen =
                  draft.timeSlot !== null &&
                  getOpenSlots({
                    currentHour: currentCentralHour(),
                    isToday: day.value === days[0]?.value,
                  }).includes(draft.timeSlot);
                update({
                  date: day.value,
                  timeSlot: stillOpen ? draft.timeSlot : null,
                });
              }}
              style={[styles.dayChip, selected && styles.chipOn]}
            >
              <Text style={[styles.dayLabel, selected && styles.chipTextOn]}>
                {day.label}
              </Text>
              <Text style={[styles.dayNumber, selected && styles.chipTextOn]}>
                {day.day}
              </Text>
            </PressScale>
          );
        })}
      </ScrollView>

      <Text style={styles.label}>Arrival window</Text>
      {draft.date && slots.length === 0 ? (
        <Text style={styles.empty}>
          No windows left today. Pick another day.
        </Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.chipRow}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroller}
        >
          {slots.map((slot) => {
            const selected = draft.timeSlot === slot;
            return (
              <PressScale
                accessibilityLabel={slot}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                haptic
                key={slot}
                onPress={() => update({ timeSlot: slot })}
                style={[styles.chip, selected && styles.chipOn]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextOn]}>
                  {formatSlotChip(slot)}
                </Text>
              </PressScale>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};
