// Shared buttons. Real buttons for screen readers and keyboards.
// (Written with help from Claude, Anthropic.)
import type { ReactNode } from "react";
import { ActivityIndicator, type StyleProp, type ViewStyle } from "react-native";

import { Press } from "./press";

import { T } from "./text";
import { C } from "./theme";

type Props = {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  kind?: "primary" | "secondary" | "text" | "danger";
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Red label on a secondary/text button (e.g. Remove). */
  danger?: boolean;
  /** Longer label for screen readers when the visible label is short. */
  a11yLabel?: string;
};

export function Button({ label, onPress, icon, kind = "primary", disabled, busy, style, danger, a11yLabel }: Props) {
  const primary = kind === "primary";
  const text = kind === "text" || kind === "danger";
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ disabled: !!disabled || !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        {
          height: text ? 44 : 52,
          borderRadius: 14,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingHorizontal: 16,
          backgroundColor: primary ? C.primary : text ? "transparent" : C.card,
          borderWidth: kind === "secondary" ? 1.5 : 0,
          borderColor: C.primary,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? "#FFFFFF" : C.primary} />
      ) : (
        <>
          {icon}
          <T w={600} size={15} color={primary ? "#FFFFFF" : kind === "danger" || danger ? C.danger : C.primaryText}>
            {label}
          </T>
        </>
      )}
    </Press>
  );
}
