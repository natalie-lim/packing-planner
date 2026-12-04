// Text and TextInput that always use IBM Plex Sans. (Written with help from Claude, Anthropic.)
import { Text, TextInput, type TextInputProps, type TextProps } from "react-native";

import { C, F, type Weight } from "./theme";

type TProps = TextProps & { w?: Weight; size?: number; color?: string };

export function T({ w = 400, size = 15, color = C.ink, style, ...rest }: TProps) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: F[w], fontSize: size, color, fontVariant: ["tabular-nums"] }, style]}
    />
  );
}

export function Input({ style, ...rest }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#7D8C85"
      {...rest}
      style={[
        {
          fontFamily: F[400],
          fontSize: 16,
          color: C.ink,
          height: 48,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: C.border,
          backgroundColor: C.card,
          paddingHorizontal: 14,
          // Web: brand-colored focus ring instead of the browser default.
          outlineColor: C.primary,
        },
        style,
      ]}
    />
  );
}
