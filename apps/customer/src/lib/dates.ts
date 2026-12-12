import { bookingTimeZone } from "@callcastlecare/api";

const DAYS_AHEAD = 14;
const MS_PER_DAY = 86_400_000;

export interface DayOption {
  /** YYYY-MM-DD in the booking time zone. */
  value: string;
  weekday: string;
  day: string;
  label: string;
}

const partsFor = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone: bookingTimeZone,
    weekday: "short",
    year: "numeric",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    day: get("day"),
    month: get("month"),
    weekday: get("weekday"),
    year: get("year"),
  };
};

/** The next two weeks, starting today in Central time. */
export const getUpcomingDays = (now: Date = new Date()): DayOption[] =>
  Array.from({ length: DAYS_AHEAD }, (_, index) => {
    const date = new Date(now.getTime() + index * MS_PER_DAY);
    const { day, month, weekday, year } = partsFor(date);
    let label = weekday;
    if (index === 0) {
      label = "Today";
    } else if (index === 1) {
      label = "Tomorrow";
    }
    return {
      day: String(Number(day)),
      label,
      value: `${year}-${month}-${day}`,
      weekday,
    };
  });

export const formatDayLabel = (value: string) => {
  if (!value) {
    return "";
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1, 12));
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    weekday: "short",
  }).format(date);
};

const pad = (value: number) => String(value).padStart(2, "0");

/** The native picker works in device-local dates; bookings use YYYY-MM-DD. */
export const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Noon avoids the date flipping across a daylight-saving boundary. */
export const fromDateKey = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12);
};

export const addDaysToKey = (key: string, days: number) => {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

/** Current hour (0–23) in the booking time zone. */
export const getCurrentBookingHour = (now: Date = new Date()) =>
  Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: bookingTimeZone,
    }).format(now)
  );
