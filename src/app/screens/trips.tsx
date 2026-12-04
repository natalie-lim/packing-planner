// My trips + New trip sheet. Carry-on only: name, days, carry-on weight limit.
// (Redesigned with help from Claude, Anthropic.)
import { router } from "expo-router";
import { CalendarDays, Ellipsis, Plus, Trash2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuthUser } from "@/hooks/use-auth-user";
import { addDays, countdown, daysBetween, fmtDay, fromISO, toISO, today, tripRange } from "@/lib/dates";
import { ensureUser } from "@/lib/firebase";
import { createTrip, deleteTrip, subscribeTrips, type Trip } from "@/services/addtrips";
import { logOut } from "@/services/auth";
import { Button } from "@/ui/buttons";
import { RangeCalendar } from "@/ui/range-calendar";
import { Sheet } from "@/ui/sheet";
import { Input, T } from "@/ui/text";
import { C } from "@/ui/theme";
import { WeightBar } from "@/ui/weight-card";

const DEFAULT_LIMIT = "15";

function Label({ children }: { children: string }) {
  return <T w={600} size={13} color={C.label}>{children}</T>;
}

type SortBy = "date" | "added";

const addedAt = (t: Trip) => {
  const c = t.createdAt as { toMillis?: () => number } | null | undefined;
  return c?.toMillis ? c.toMillis() : Date.now(); // just created: not synced yet
};

/**
 * Trip date: upcoming and current trips soonest first, then past trips (most recent first),
 * then trips without dates. Recently added: newest first. (Added with help from Claude, Anthropic.)
 */
function sortTrips(trips: Trip[], by: SortBy): Trip[] {
  const list = [...trips];
  if (by === "added") return list.sort((a, b) => addedAt(b) - addedAt(a));
  const now = today();
  const group = (t: Trip) => {
    if (!t.startDate) return 2;
    const end = addDays(fromISO(t.startDate), t.numDays - 1);
    return daysBetween(now, end) >= 0 ? 0 : 1;
  };
  return list.sort((a, b) => {
    const ga = group(a);
    const gb = group(b);
    if (ga !== gb) return ga - gb;
    if (ga === 2) return addedAt(b) - addedAt(a);
    const diff = fromISO(a.startDate!).getTime() - fromISO(b.startDate!).getTime();
    return ga === 0 ? diff : -diff;
  });
}

export default function TripsScreen() {
  const { user } = useAuthUser();
  const [uid, setUid] = useState<string | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("date");
  // Trip whose "⋯" menu is open, and whether we're on the "are you sure?" step.
  const [menuTrip, setMenuTrip] = useState<Trip | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const closeMenu = () => {
    setMenuTrip(null);
    setConfirmDelete(false);
    setDeleteError(null);
  };

  const removeTrip = async () => {
    if (!uid || !menuTrip || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteTrip(uid, menuTrip.id);
      closeMenu();
    } catch (e) {
      console.warn("deleteTrip failed", e);
      setDeleteError("Couldn't delete this trip. Check your connection and try again.");
    } finally {
      setDeleting(false);
    }
  };
  const [name, setName] = useState("");
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [weightLimit, setWeightLimit] = useState(DEFAULT_LIMIT);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    ensureUser()
      .then((userId) => {
        if (cancelled) return;
        setUid(userId);
        unsubscribe = subscribeTrips(
          userId,
          (next) => {
            setTrips(next);
            setLoading(false);
            setLoadError(null);
          },
          (e) => {
            setLoadError(e.message);
            setLoading(false);
          },
        );
      })
      .catch((e: Error) => {
        setLoadError(e.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const openTrip = (id: string) =>
    router.navigate({ pathname: "/screens/pack", params: { tripId: id } });

  const addTrip = async () => {
    if (!uid || saving) return;
    const limit = Number(weightLimit);
    if (!name.trim()) return setCreateError("Give your trip a name.");
    if (!start || !end) {
      setCalendarOpen(true);
      return setCreateError("Pick your leave and return dates.");
    }
    const numDays = daysBetween(start, end) + 1;
    if (!Number.isFinite(limit) || limit <= 0) return setCreateError("Enter a weight limit above 0 lb.");
    setSaving(true);
    setCreateError(null);
    try {
      const id = await createTrip(uid, { name, numDays, startDate: toISO(start), weightLimitLbs: limit });
      setCreateOpen(false);
      setName("");
      setStart(null);
      setEnd(null);
      setCalendarOpen(true);
      setWeightLimit(DEFAULT_LIMIT);
      openTrip(id);
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : "Couldn't create this trip.");
    } finally {
      setSaving(false);
    }
  };

  const initial = (user?.displayName || user?.email || "?").trim()[0]?.toUpperCase() ?? "?";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 6 }}>
          <T w={700} size={28} accessibilityRole="header" style={{ flex: 1, letterSpacing: -0.4 }}>My Trips</T>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Account and log out"
            onPress={() => setAccountOpen(true)}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.mint, alignItems: "center", justifyContent: "center" }}
          >
            <T w={700} size={15}>{initial}</T>
          </Pressable>
        </View>

        {trips.length > 1 && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <T w={600} size={13} color={C.label}>Sort by</T>
            <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 4, backgroundColor: C.track, borderRadius: 10, padding: 3 }}>
              {([
                { key: "date", label: "Trip date" },
                { key: "added", label: "Recently added" },
              ] as const).map((o) => {
                const on = o.key === sortBy;
                return (
                  <Pressable
                    key={o.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => setSortBy(o.key)}
                    style={{ height: 32, paddingHorizontal: 12, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.card : "transparent" }}
                  >
                    <T w={on ? 700 : 500} size={13} color={on ? C.ink : C.label}>{o.label}</T>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {loading ? (
          <ActivityIndicator color={C.primary} style={{ paddingVertical: 40 }} />
        ) : loadError ? (
          <View style={{ backgroundColor: C.card, borderRadius: 14, padding: 16 }}>
            <T size={15} color={C.danger}>{loadError}</T>
          </View>
        ) : trips.length === 0 ? (
          <View style={{ backgroundColor: C.card, borderRadius: 18, padding: 18, gap: 6 }}>
            <T w={700} size={17}>No trips yet</T>
            <T size={14.5} color={C.muted}>Start one to build your packing list.</T>
          </View>
        ) : (
          sortTrips(trips, sortBy).map((trip) => {
            const over = trip.totalWeightLbs - trip.weightLimitLbs;
            return (
              <View key={trip.id} style={{ backgroundColor: C.card, borderRadius: 18 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${trip.name}`}
                onPress={() => openTrip(trip.id)}
                style={{ padding: 16, gap: 12 }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 36 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    {countdown(trip) && <T w={600} size={12} color={C.primaryText}>{countdown(trip)}</T>}
                    <T w={700} size={19}>{trip.name}</T>
                    <T size={13.5} color={C.muted}>
                      {tripRange(trip) ? `${tripRange(trip)} · ` : ""}
                      {trip.numDays} {trip.numDays === 1 ? "day" : "days"}
                    </T>
                  </View>
                </View>
                <View style={{ gap: 6 }}>
                  <View style={{ flexDirection: "row" }}>
                    <T size={13} color={C.label} style={{ flex: 1 }}>Weight</T>
                    <T w={600} size={13}>{trip.totalWeightLbs.toFixed(1)} / {trip.weightLimitLbs} lb</T>
                  </View>
                  <WeightBar total={trip.totalWeightLbs} limit={trip.weightLimitLbs} height={6} />
                </View>
                {over > 0.05 && (
                  <View style={{ alignSelf: "flex-start", backgroundColor: C.sand, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <T w={600} size={12} color={C.sandText}>{over.toFixed(1)} lb over</T>
                  </View>
                )}
              </Pressable>
              {/* Sibling of the card's button (not inside it), top-right corner. */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Options for ${trip.name}`}
                onPress={() => setMenuTrip(trip)}
                style={{ position: "absolute", top: 8, right: 8, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" }}
              >
                <Ellipsis size={22} color={C.label} />
              </Pressable>
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <Button
          label="New trip"
          icon={<Plus size={18} color="#FFFFFF" strokeWidth={2.2} />}
          onPress={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
        />
      </View>

      {createOpen && (
        <Sheet
          title="New trip"
          onClose={() => setCreateOpen(false)}
          disabled={saving}
          footer={
            <View style={{ gap: 8 }}>
              {createError && <T size={14} color={C.danger} style={{ textAlign: "center" }}>{createError}</T>}
              <Button label="Create trip" onPress={addTrip} busy={saving} disabled={!uid} />
            </View>
          }
        >
          <View style={{ gap: 6 }}>
            <Label>Name</Label>
            <Input value={name} onChangeText={setName} placeholder="e.g. Chicago trip" maxLength={60} accessibilityLabel="Trip name" />
          </View>
          <View style={{ gap: 6 }}>
            <Label>Dates</Label>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: calendarOpen }}
              onPress={() => setCalendarOpen((o) => !o)}
              style={{ flexDirection: "row", borderWidth: 1, borderColor: calendarOpen ? C.primary : C.border, borderRadius: 12, overflow: "hidden" }}
            >
              {[
                { k: "Leave", d: start },
                { k: "Return", d: end },
              ].map(({ k, d }, idx) => (
                <View key={k} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 8, gap: 2, borderLeftWidth: idx ? 1 : 0, borderColor: C.line }}>
                  <T size={12} color={C.muted}>{k}</T>
                  <T w={600} size={15} color={d ? C.ink : C.muted}>{d ? fmtDay(d) : "Pick a date"}</T>
                </View>
              ))}
              <View style={{ width: 44, alignItems: "center", justifyContent: "center" }}>
                <CalendarDays size={18} color={C.primaryText} />
              </View>
            </Pressable>
            {start && end && (
              <T size={13} color={C.muted}>
                {daysBetween(start, end) + 1} {daysBetween(start, end) === 0 ? "day" : "days"}
              </T>
            )}
            {calendarOpen && (
              <RangeCalendar
                start={start}
                end={end}
                onChange={(s2, e2) => {
                  setStart(s2);
                  setEnd(e2);
                  setCreateError(null);
                  if (s2 && e2) setCalendarOpen(false);
                }}
              />
            )}
          </View>
          <View style={{ gap: 6 }}>
            <Label>Carry-on limit</Label>
            <View style={{ height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, flexDirection: "row", alignItems: "center", paddingRight: 14 }}>
              <Input
                value={weightLimit}
                onChangeText={setWeightLimit}
                keyboardType="decimal-pad"
                accessibilityLabel="Carry-on weight limit in pounds"
                style={{ flex: 1, minWidth: 0, width: "100%", borderWidth: 0, height: 46, backgroundColor: "transparent" }}
              />
              <T size={15} color={C.muted}>lb</T>
            </View>
          </View>
        </Sheet>
      )}

      {menuTrip && (
        <Sheet
          title={confirmDelete ? `Delete “${menuTrip.name}”?` : menuTrip.name}
          onClose={closeMenu}
          disabled={deleting}
          footer={
            confirmDelete ? (
              <View style={{ gap: 4 }}>
                {deleteError && <T size={14} color={C.danger} style={{ textAlign: "center", marginBottom: 6 }}>{deleteError}</T>}
                <Button
                  label="Delete trip"
                  icon={<Trash2 size={18} color="#FFFFFF" />}
                  onPress={removeTrip}
                  busy={deleting}
                  style={{ backgroundColor: C.danger }}
                />
                <Button kind="text" label="Cancel" onPress={closeMenu} disabled={deleting} />
              </View>
            ) : (
              <Button
                kind="secondary"
                danger
                label="Delete trip"
                icon={<Trash2 size={18} color={C.danger} />}
                onPress={() => setConfirmDelete(true)}
                style={{ borderColor: C.border, borderWidth: 1 }}
              />
            )
          }
        >
          {confirmDelete ? (
            <T size={15} color={C.label} style={{ lineHeight: 21 }}>
              This removes the trip and all its items and moments. You can’t undo this.
            </T>
          ) : (
            <T size={14} color={C.muted}>
              {tripRange(menuTrip) ? `${tripRange(menuTrip)} · ` : ""}
              {menuTrip.numDays} {menuTrip.numDays === 1 ? "day" : "days"}
            </T>
          )}
        </Sheet>
      )}

      {accountOpen && (
        <Sheet
          title="Account"
          onClose={() => setAccountOpen(false)}
          footer={
            <Button
              kind="secondary"
              label="Log out"
              onPress={() => {
                setAccountOpen(false);
                logOut().catch((e) => console.warn("logOut failed", e));
              }}
            />
          }
        >
          <T size={15} color={C.muted}>{user?.email ? `Signed in as ${user.email}` : "Signed in"}</T>
        </Sheet>
      )}
    </SafeAreaView>
  );
}
