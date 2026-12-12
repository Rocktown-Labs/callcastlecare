/** CastleCare design tokens. One source for color, space, radius and type. */
export const colors = {
  background: "#ffffff",
  ink: "#080c16",
  inkMuted: "#5b6472",
  inkSubtle: "#8a93a0",
  lime: "#a3e635",
  limeDeep: "#4d7c0f",
  limeSoft: "#ecfccb",
  line: "#e6e8ec",
  surface: "#f3f4f6",
  surfacePressed: "#e8eaee",
  white: "#ffffff",
} as const;

/** Dark surfaces for the booking hero, matching the web hero. */
export const night = {
  background: "#080c16",
  field: "rgba(255, 255, 255, 0.06)",
  fieldPressed: "rgba(255, 255, 255, 0.10)",
  limeGlow: "rgba(163, 230, 53, 0.14)",
  line: "rgba(255, 255, 255, 0.08)",
  raised: "#0f1522",
  text: "#ffffff",
  textMuted: "rgba(255, 255, 255, 0.64)",
  textSubtle: "rgba(255, 255, 255, 0.42)",
} as const;

export const space = {
  lg: 16,
  md: 12,
  page: 20,
  section: 32,
  sm: 8,
  xl: 20,
  xs: 4,
  xxl: 24,
} as const;

export const radius = {
  lg: 24,
  md: 18,
  pill: 999,
  sm: 12,
} as const;

export const type = {
  body: { fontSize: 16, fontWeight: "400" },
  callout: { fontSize: 15, fontWeight: "500" },
  caption: { fontSize: 13, fontWeight: "500" },
  display: { fontSize: 34, fontWeight: "800", letterSpacing: -0.8 },
  headline: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
} as const;

/** Press feedback spring: critically damped, quick. */
export const pressSpring = { damping: 30, mass: 0.6, stiffness: 520 } as const;
