// Screen headers. (Written with help from Claude, Anthropic.)
import { router } from "expo-router";
import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { T } from "./text";
import { C } from "./theme";

/** Tab screens: "‹ Trips" link, big title, optional subtitle. */
export function TabHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.navigate("/screens/trips")}
        hitSlop={8}
        style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 2, minHeight: 32 }}
      >
        <ChevronLeft size={16} color={C.primary} strokeWidth={2.2} />
        <T w={500} size={14} color={C.primary}>Trips</T>
      </Pressable>
      <T w={700} size={28} accessibilityRole="header" style={{ letterSpacing: -0.4 }}>{title}</T>
      {subtitle ? <T size={14} color={C.muted}>{subtitle}</T> : null}
    </View>
  );
}

/** Flow screens: back or close button, title, optional right side. */
export function FlowHeader({
  title,
  close,
  onBack,
  right,
}: {
  title: string;
  close?: boolean;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const Icon = close ? X : ChevronLeft;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={close ? "Close" : "Back"}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.navigate("/screens/trips")))}
        style={{ width: 44, height: 44, marginLeft: -10, alignItems: "center", justifyContent: "center" }}
      >
        <Icon size={22} color={C.ink} strokeWidth={2.2} />
      </Pressable>
      <T w={700} size={20} accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      {right}
    </View>
  );
}

/** Rehearsal progress: "1 of 4" and segments. */
export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <View style={{ gap: 8 }}>
      <T w={600} size={13} color={C.muted}>{step} of {total}</T>
      <View style={{ flexDirection: "row", gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? C.primary : C.border }} />
        ))}
      </View>
    </View>
  );
}
