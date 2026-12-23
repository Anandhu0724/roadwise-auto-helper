import { DarkTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// AutomatA's idea: an instrument cluster at night. Electric blue means healthy, hazard amber means act.
// Both appearances are the same dark cluster.
const cluster = {
  background: "#0a0c10",
  foreground: "#eef1f5",
  card: "#15181e",
  cardForeground: "#eef1f5",
  primary: "#1f6bff",
  primaryForeground: "#ffffff",
  secondary: "#1f242c",
  secondaryForeground: "#eef1f5",
  muted: "#1f242c",
  mutedForeground: "#96a0ac",
  destructive: "#ff5a5f",
  destructiveForeground: "#1a0506",
  border: "#282e38",
  input: "#1c2129",
  electric: "#69a4ff",
  amber: "#ffb224",
} as const;

export const palette = { light: cluster, dark: cluster } as const;

// Brushed chrome, light to shadow and back.
export const chrome = ["#f4f6f8", "#9aa3ae", "#e3e7ec", "#6f7884"] as const;

export const fonts = {
  body: "Barlow_400Regular",
  medium: "Barlow_500Medium",
  semi: "Barlow_600SemiBold",
  cond: "BarlowCondensed_600SemiBold",
  display: "BarlowCondensed_700Bold",
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    dark: true,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DarkTheme),
  dark: navigationTheme("dark", DarkTheme),
};
