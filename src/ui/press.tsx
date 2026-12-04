// Pressable with a plain (non-function) style and its own pressed effect.
// NativeWind drops function styles like style={({ pressed }) => …} on iOS/Android,
// which made buttons and cards lose their backgrounds. (Written with help from Claude, Anthropic.)
import { useState } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

type Props = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  pressedOpacity?: number;
};

export function Press({ style, pressedOpacity = 0.75, onPressIn, onPressOut, ...rest }: Props) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[style, pressed ? { opacity: pressedOpacity } : null]}
    />
  );
}
