/**
 * CastleCare design tokens. The app is dark everywhere, matching the web
 * hero and the brand's night photography: navy ground, white type, lime
 * for the one thing to do next.
 */
export const colors = {
  /** App background, the web hero's navy. */
  background: "#080c16",
  danger: "#fb7185",
  /** Controls and rows inside a raised card. */
  fill: "rgba(255, 255, 255, 0.06)",
  fillPressed: "rgba(255, 255, 255, 0.11)",
  lime: "#a3e635",
  limeGlow: "rgba(163, 230, 53, 0.13)",
  /** Text and icons placed on lime. */
  limeInk: "#0b1205",
  limeLine: "rgba(163, 230, 53, 0.55)",
  line: "rgba(255, 255, 255, 0.08)",
  lineStrong: "rgba(255, 255, 255, 0.16)",
  /** Cards that sit on the background. */
  raised: "#0f1522",
  /** Photo scrims: transparent to the background navy. */
  scrimClear: "rgba(8, 12, 22, 0)",
  scrimSoft: "rgba(8, 12, 22, 0.55)",
  scrimSolid: "rgba(8, 12, 22, 0.94)",
  text: "#ffffff",
  textMuted: "rgba(255, 255, 255, 0.66)",
  textSubtle: "rgba(255, 255, 255, 0.42)",
} as const;

export const space = {
  lg: 16,
  md: 12,
  page: 20,
  section: 36,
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
  xl: 30,
} as const;

export const type = {
  body: { fontSize: 16, fontWeight: "400", lineHeight: 22 },
  callout: { fontSize: 15, fontWeight: "500" },
  caption: { fontSize: 13, fontWeight: "500" },
  display: { fontSize: 34, fontWeight: "800", letterSpacing: -0.8 },
  eyebrow: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  headline: { fontSize: 17, fontWeight: "700", letterSpacing: -0.2 },
  hero: {
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1.2,
    lineHeight: 42,
  },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
} as const;

/** Press feedback spring: critically damped, quick. */
export const pressSpring = { damping: 30, mass: 0.6, stiffness: 520 } as const;
