// Bottom sheet used for New trip, Move item, Add moment and the bag guide.
// (Written with help from Claude, Anthropic.)
import { X } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { T } from "./text";
import { C } from "./theme";

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Pinned under the scrolling content (main buttons). */
  footer?: ReactNode;
  disabled?: boolean;
};

export function Sheet({ title, onClose, children, footer, disabled }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const close = () => {
    if (!disabled) onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ height, justifyContent: "flex-end", backgroundColor: C.scrim }}
      >
        <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={close} />
        <View
          style={{
            maxHeight: height * 0.92,
            backgroundColor: C.card,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            paddingTop: 10,
            paddingHorizontal: 20,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
            gap: 14,
          }}
        >
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "#C7D3CB" }} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <T w={700} size={21} style={{ flex: 1 }} accessibilityRole="header">
              {title}
            </T>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={close}
              hitSlop={8}
              style={{ width: 44, height: 44, marginRight: -10, alignItems: "center", justifyContent: "center" }}
            >
              <X size={22} color={C.ink} />
            </Pressable>
          </View>
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{ gap: 14 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
