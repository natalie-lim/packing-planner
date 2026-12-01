import { useEffect, useState } from "react";

import { ensureUser } from "@/lib/firebase";
import { subscribeActivities, type Activity } from "@/services/activities";
import { subscribeTrip, type Trip } from "@/services/addtrips";
import { subscribeItems, type PackedItem } from "@/services/items";

type TripData = {
  uid: string | null;
  trip: Trip | null;
  items: PackedItem[];
  activities: Activity[];
  loading: boolean;
  error: string | null;
};

/** Live trip + items for a screen that needs both. `tripId` comes from the route. */
export function useTrip(tripId?: string): TripData {
  const [uid, setUid] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [items, setItems] = useState<PackedItem[] | null>(null);
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    ensureUser()
      .then((id) => !cancelled && setUid(id))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!uid || !tripId) return;
    const onError = (e: Error) => setError(e.message);
    const unsubTrip = subscribeTrip(uid, tripId, setTrip, onError);
    const unsubItems = subscribeItems(uid, tripId, setItems, onError);
    const unsubActivities = subscribeActivities(
      uid,
      tripId,
      setActivities,
      onError,
    );
    return () => {
      unsubTrip();
      unsubItems();
      unsubActivities();
    };
  }, [uid, tripId]);

  if (!tripId) {
    return { uid, trip: null, items: [], activities: [], loading: false, error: "No trip selected." };
  }
  if (trip === null && !error) {
    return { uid, trip: null, items: [], activities: [], loading: false, error: "Trip not found." };
  }
  return {
    uid,
    trip: trip ?? null,
    items: items ?? [],
    activities: activities ?? [],
    loading:
      !error && (trip === undefined || items === null || activities === null),
    error,
  };
}
