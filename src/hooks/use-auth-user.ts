import type { User } from "firebase/auth";
import { useEffect, useState } from "react";

import { subscribeAuth } from "@/services/auth";

/** `ready` is false until Firebase has restored any persisted session. */
export function useAuthUser(): { user: User | null; ready: boolean } {
  const [state, setState] = useState<{ user: User | null; ready: boolean }>({
    user: null,
    ready: false,
  });
  useEffect(
    () => subscribeAuth((user) => setState({ user, ready: true })),
    [],
  );
  return state;
}
