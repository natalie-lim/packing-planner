// Navigation between rehearsal steps. (Written with help from Claude, Anthropic.)
import { router } from "expo-router";

import type { Moment } from "@/lib/rehearse";

/** Opens one moment. `all` = part of "Rehearse all" (replace so Back returns to the list). */
export function openMoment(tripId: string, m: Moment, all?: boolean, replace?: boolean) {
  const go = replace ? router.replace : router.navigate;
  go({
    pathname: m.kind === "weight" ? "/screens/weight" : "/screens/moment",
    params: { tripId, key: m.key, ...(all ? { all: "1" } : {}) },
  });
}
