import { MenuView } from "@expo/ui/community/menu";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { PressScale } from "@/components/press-scale";
import { Scrim } from "@/components/scrim";
import { useBooking } from "@/lib/booking";
import {
  getBookableDays,
  getMissingDetail,
  getOpenSlots,
} from "@/lib/booking-flow";
import { formatDollars, services } from "@/lib/catalog";
import { formatDayLabel, getCurrentBookingHour } from "@/lib/dates";
import type { DayOption } from "@/lib/dates";
import { serviceImages } from "@/lib/images";
import { colors, radius, space, type } from "@/theme";

const ROW_HEIGHT = 58;
const BADGE_SIZE = 32;
const TILE_HEIGHT = 128;

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    backgroundColor: colors.fill,
    borderRadius: radius.pill,
    height: BADGE_SIZE,
    justifyContent: "center",
    width: BADGE_SIZE,
  },
  check: {
    alignItems: "center",
    backgroundColor: colors.lime,
    borderRadius: radius.pill,
    height: 22,
    justifyContent: "center",
    position: "absolute",
    right: 8,
    top: 8,
    width: 22,
  },
  checkOff: {
    backgroundColor: colors.scrimSoft,
    borderColor: colors.lineStrong,
    borderWidth: 1.5,
  },
  cta: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: space.sm,
    height: 56,
    justifyContent: "center",
    marginTop: space.lg,
  },
  ctaIdle: { backgroundColor: colors.limeGlow },
  ctaReady: { backgroundColor: colors.lime },
  ctaText: { ...type.headline, fontWeight: "800" },
  ctaTextIdle: { color: colors.lime },
  ctaTextReady: { color: colors.limeInk },
  footnote: {
    ...type.caption,
    color: colors.textSubtle,
    marginTop: space.md,
    textAlign: "center",
  },
  group: {
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: space.md,
  },
  input: {
    ...type.body,
    color: colors.text,
    flex: 1,
    height: ROW_HEIGHT,
  },
  menuRow: { height: ROW_HEIGHT },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: space.md,
    height: ROW_HEIGHT,
    paddingHorizontal: space.md,
  },
  rowLabel: { ...type.body, color: colors.text, flex: 1 },
  separator: {
    backgroundColor: colors.line,
    height: StyleSheet.hairlineWidth,
    marginLeft: space.md + BADGE_SIZE + space.md,
  },
  subtitle: { ...type.callout, color: colors.textMuted, marginTop: space.xs },
  tile: {
    backgroundColor: colors.fill,
    borderColor: colors.line,
    borderCurve: "continuous",
    borderRadius: radius.md,
    borderWidth: 2,
    flex: 1,
    height: TILE_HEIGHT,
    justifyContent: "flex-end",
    overflow: "hidden",
    padding: 10,
  },
  tileName: { ...type.callout, color: colors.text, fontWeight: "800" },
  tileOn: { borderColor: colors.lime },
  tilePrice: { ...type.caption, color: colors.textMuted, marginTop: 1 },
  tiles: { flexDirection: "row", gap: space.sm, marginTop: space.lg },
  title: { ...type.title, color: colors.text },
  value: { ...type.body, color: colors.textMuted },
  valueEmpty: { color: colors.lime, fontWeight: "600" },
});

const RowIcon = ({ name }: { name: SFSymbol }) => (
  <View style={styles.badge}>
    <SymbolView name={name} size={15} tintColor={colors.lime} />
  </View>
);

const Row = ({ children }: { children: ReactNode }) => (
  <View style={styles.row}>{children}</View>
);

const Separator = () => <View style={styles.separator} />;

const isNamedDay = (label: string) => label === "Today" || label === "Tomorrow";

/** "Today, Sat, Dec 12" in the menu; "Today" or "Mon, Dec 14" on the row. */
const dayMenuTitle = (day: DayOption) =>
  isNamedDay(day.label)
    ? `${day.label}, ${formatDayLabel(day.value)}`
    : formatDayLabel(day.value);

const dayRowValue = (day: DayOption | undefined) => {
  if (!day) {
    return null;
  }
  return isNamedDay(day.label) ? day.label : formatDayLabel(day.value);
};

interface MenuRowProps {
  choices: { id: string; title: string }[];
  icon: SFSymbol;
  label: string;
  menuTitle: string;
  onChoose: (id: string) => void;
  placeholder: string;
  selectedId: string | null;
  value: string | null;
  /** The native menu sizes to its content, so rows pass their width. */
  width: number;
}

/** A grouped-list row that opens a native menu anywhere it is tapped. */
const MenuRow = ({
  choices,
  icon,
  label,
  menuTitle,
  onChoose,
  placeholder,
  selectedId,
  value,
  width,
}: MenuRowProps) => (
  <View style={styles.menuRow}>
    <MenuView
      actions={choices.map((choice) => ({
        id: choice.id,
        state: choice.id === selectedId ? "on" : "off",
        title: choice.title,
      }))}
      colorScheme="dark"
      onPressAction={({ nativeEvent }) => onChoose(nativeEvent.event)}
      title={menuTitle}
    >
      <View
        accessibilityLabel={`${label}, ${value ?? placeholder}`}
        accessibilityRole="button"
        style={[styles.row, width > 0 && { width }]}
      >
        <RowIcon name={icon} />
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={[styles.value, !value && styles.valueEmpty]}>
          {value ?? placeholder}
        </Text>
        <SymbolView
          name="chevron.up.chevron.down"
          size={11}
          tintColor={value ? colors.textSubtle : colors.lime}
          weight="semibold"
        />
      </View>
    </MenuView>
  </View>
);

interface BookingCardProps {
  onSubmit: () => void;
}

/**
 * The web hero's "Book a service" card, laid out for iPhone: service
 * tiles, then address, date and arrival window as one grouped list.
 */
export const BookingCard = ({ onSubmit }: BookingCardProps) => {
  const { draft, toggleService, update } = useBooking();
  const currentHour = getCurrentBookingHour();
  const days = getBookableDays({ currentHour });
  const isToday = (key: string) =>
    days[0]?.label === "Today" && days[0].value === key;
  const slots = getOpenSlots({ currentHour, isToday: isToday(draft.date) });
  const selectedDay = days.find((day) => day.value === draft.date);
  const [rowWidth, setRowWidth] = useState(0);
  const missing = getMissingDetail(draft);
  const ready = missing === null;

  const chooseDate = (key: string) => {
    const stillOpen =
      draft.timeSlot !== null &&
      getOpenSlots({ currentHour, isToday: isToday(key) }).includes(
        draft.timeSlot
      );
    update({ date: key, timeSlot: stillOpen ? draft.timeSlot : null });
  };

  return (
    <View>
      <Text accessibilityRole="header" style={styles.title}>
        Book a service
      </Text>
      <Text style={styles.subtitle}>
        Pick one or more, then where and when.
      </Text>

      <View style={styles.tiles}>
        {services.map((service) => {
          const selected = draft.services.includes(service.id);
          return (
            <PressScale
              accessibilityLabel={`${service.name}, from ${formatDollars(service.startingCents)}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              haptic
              key={service.id}
              onPress={() => toggleService(service.id)}
              style={[styles.tile, selected && styles.tileOn]}
            >
              <Image
                accessibilityIgnoresInvertColors
                contentFit="cover"
                source={serviceImages[service.id]}
                style={StyleSheet.absoluteFill}
              />
              <Scrim startAt={0.2} />
              <View style={[styles.check, !selected && styles.checkOff]}>
                {selected ? (
                  <SymbolView
                    name="checkmark"
                    size={11}
                    tintColor={colors.limeInk}
                    weight="heavy"
                  />
                ) : null}
              </View>
              <Text numberOfLines={1} style={styles.tileName}>
                {service.shortName}
              </Text>
              <Text style={styles.tilePrice}>
                from {formatDollars(service.startingCents)}
              </Text>
            </PressScale>
          );
        })}
      </View>

      <View
        onLayout={(event) =>
          // Rows sit inside the 1pt group border on both sides.
          setRowWidth(event.nativeEvent.layout.width - 2)
        }
        style={styles.group}
      >
        <Row>
          <RowIcon name="mappin" />
          <TextInput
            accessibilityLabel="Service address"
            autoComplete="street-address"
            autoCorrect={false}
            enterKeyHint="done"
            keyboardAppearance="dark"
            onChangeText={(address) => update({ address })}
            placeholder="Service address"
            placeholderTextColor={colors.textSubtle}
            selectionColor={colors.lime}
            style={styles.input}
            textContentType="fullStreetAddress"
            value={draft.address}
          />
        </Row>
        <Separator />
        <MenuRow
          choices={days.map((day) => ({
            id: day.value,
            title: dayMenuTitle(day),
          }))}
          icon="calendar"
          label="Date"
          menuTitle="Choose a day"
          onChoose={chooseDate}
          placeholder="Choose"
          selectedId={draft.date || null}
          value={dayRowValue(selectedDay)}
          width={rowWidth}
        />
        <Separator />
        <MenuRow
          choices={slots.map((slot) => ({ id: slot, title: slot }))}
          icon="clock"
          label="Arrival"
          menuTitle="2-hour arrival window"
          onChoose={(id) => {
            const slot = slots.find((item) => item === id);
            if (slot) {
              update({ timeSlot: slot });
            }
          }}
          placeholder={slots.length > 0 ? "Choose" : "Full that day"}
          selectedId={draft.timeSlot}
          value={draft.timeSlot}
          width={rowWidth}
        />
      </View>

      <PressScale
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        haptic
        onPress={onSubmit}
        style={[styles.cta, ready ? styles.ctaReady : styles.ctaIdle]}
      >
        <Text
          style={[
            styles.ctaText,
            ready ? styles.ctaTextReady : styles.ctaTextIdle,
          ]}
        >
          {missing ?? "Get quote"}
        </Text>
        {ready ? (
          <SymbolView
            name="arrow.right"
            size={16}
            tintColor={colors.limeInk}
            weight="bold"
          />
        ) : null}
      </PressScale>
      <Text style={styles.footnote}>
        2-hour arrival windows. Exact price before you pay.
      </Text>
    </View>
  );
};
