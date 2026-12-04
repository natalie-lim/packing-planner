// Icon for a rehearsal moment. (Written with help from Claude, Anthropic.)
import { Moon, Plane, Sun, Sunset, Weight } from "lucide-react-native";

import type { Moment } from "@/lib/rehearse";

import { C } from "./theme";

export function MomentIcon({ moment, size = 20 }: { moment: Moment; size?: number }) {
  const Icon =
    moment.kind === "security"
      ? Plane
      : moment.kind === "weight"
        ? Weight
        : moment.activity?.slot === "night"
          ? Moon
          : moment.activity?.slot === "afternoon"
            ? Sunset
            : Sun;
  return <Icon size={size} color={C.ink} strokeWidth={2} />;
}
