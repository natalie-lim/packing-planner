// Shared colors and fonts for the redesign. (Written with help from Claude, Anthropic.)
export const C = {
  bg: "#F4F5F2",
  card: "#FFFFFF",
  ink: "#23423A",
  inkStrong: "#1E3A31",
  primary: "#3B6F58",
  primaryText: "#2F5C48",
  mint: "#D3E6D8",
  mintSoft: "#EEF3EF",
  sand: "#F2DEB0",
  sandBorder: "#A8822F",
  sandText: "#4D3A0E",
  sandBar: "#C99A3A",
  warnText: "#6B4F12",
  line: "#E1E6E2",
  lineSoft: "#E8ECE9",
  border: "#D5DDD7",
  dashed: "#8FA89B",
  muted: "#5E6E66",
  label: "#4A6158",
  track: "#E6EAE6",
  danger: "#8A3B2A",
  scrim: "rgba(20,32,27,0.45)",
} as const;

/** IBM Plex Sans, one family name per weight (React Native picks weights by family name). */
export const F = {
  400: "IBMPlexSans_400Regular",
  500: "IBMPlexSans_500Medium",
  600: "IBMPlexSans_600SemiBold",
  700: "IBMPlexSans_700Bold",
} as const;

export type Weight = keyof typeof F;
