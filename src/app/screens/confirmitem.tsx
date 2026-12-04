// Check item (after one photo) / New item (typed). Same layout for both.
// (Redesigned with help from Claude, Anthropic.)
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Camera, ChevronDown, ChevronUp, Minus, Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ensureUser } from "@/lib/firebase";
import { guessFlags } from "@/lib/placement";
import { addItem } from "@/services/items";
import { Button } from "@/ui/buttons";
import { FlowHeader } from "@/ui/header";
import { Input, T } from "@/ui/text";
import { C } from "@/ui/theme";

const CATEGORIES = ["clothes", "shoes", "toiletries", "electronics", "documents", "other"];
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Rough per-item weights so a typed item never starts at a made-up 0.44 lb. */
function estimateWeight(category: string, name: string): number {
  if (guessFlags(name).laptop) return 3.0;
  return ({ clothes: 0.5, shoes: 1.8, toiletries: 0.4, electronics: 0.5, documents: 0.1 } as Record<string, number>)[category] ?? 0.5;
}

/** Best guess at an item's type from its name, used until the user picks one. */
function guessCategory(name: string): string | null {
  const n = name.toLowerCase();
  if (/laptop|macbook|ipad|tablet|charger|cable|phone|headphone|earbud|kindle|camera/.test(n)) return "electronics";
  if (/sneaker|shoe|boot|sandal|slipper|heel/.test(n)) return "shoes";
  if (/shampoo|toothbrush|toothpaste|liquid|soap|lotion|sunscreen|deodorant|razor|makeup|toiletr/.test(n)) return "toiletries";
  if (/passport|ticket|\bid\b|document|boarding/.test(n)) return "documents";
  if (/shirt|top|tee|jean|pant|short|dress|skirt|sweater|hoodie|jacket|coat|sock|underwear|pajama|pyjama|outfit|legging/.test(n)) return "clothes";
  return null;
}

type Security = "none" | "liquid" | "laptop";
const SECURITY: { key: Security; label: string }[] = [
  { key: "none", label: "Stays packed" },
  { key: "liquid", label: "Liquid" },
  { key: "laptop", label: "Laptop / tablet" },
];

function Row({ label, children, first }: { label: string; children: React.ReactNode; first?: boolean }) {
  return (
    <View style={{ minHeight: 54, flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: first ? 0 : 1, borderColor: C.lineSoft }}>
      <T w={500} size={15} style={{ flex: 1 }}>{label}</T>
      {children}
    </View>
  );
}

export default function ConfirmItemScreen() {
  const params = useLocalSearchParams<{
    tripId: string;
    photoUri?: string;
    name?: string;
    category?: string;
    laptop?: string;
    liquid?: string;
    quantity?: string;
    weightLbsEach?: string;
  }>();
  const fromPhoto = !!params.photoUri;
  const startName = params.name ?? "";
  const startCategory = params.category && CATEGORIES.includes(params.category) ? params.category : "other";
  const startFlags = fromPhoto
    ? { laptop: params.laptop === "true", liquid: params.liquid === "true" }
    : guessFlags(startName);

  const [name, setName] = useState(startName);
  const [category, setCategory] = useState(startCategory);
  const [typeOpen, setTypeOpen] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(fromPhoto);
  const [size, setSize] = useState<string | null>(startCategory === "clothes" ? "M" : null);
  const [qty, setQty] = useState(Math.max(1, Number(params.quantity) || 1));
  const [weight, setWeight] = useState(params.weightLbsEach ? String(Number(params.weightLbsEach).toFixed(1)) : "");
  const [weightTouched, setWeightTouched] = useState(!!params.weightLbsEach);
  const [security, setSecurity] = useState<Security>(startFlags.laptop ? "laptop" : startFlags.liquid ? "liquid" : "none");
  const [securityTouched, setSecurityTouched] = useState(fromPhoto);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shownWeight = weightTouched ? weight : estimateWeight(category, name).toFixed(1);

  const onName = (text: string) => {
    setName(text);
    if (error) setError(null);
    if (!categoryTouched) {
      const c = guessCategory(text) ?? "other";
      setCategory(c);
      if (c === "clothes" && !size) setSize("M");
    }
    if (!securityTouched) {
      const g = guessFlags(text);
      setSecurity(g.laptop ? "laptop" : g.liquid ? "liquid" : "none");
    }
  };

  const save = async (next: "pack" | "again") => {
    if (saving) return;
    if (!params.tripId) return setError("No trip selected. Go back and try again.");
    if (!name.trim()) return setError("Give this item a name.");
    setSaving(true);
    setError(null);
    try {
      const uid = await ensureUser();
      const w = parseFloat(shownWeight);
      await addItem(uid, params.tripId, {
        name: name.trim(),
        size: category === "clothes" ? size : null,
        quantity: qty,
        weightLbsEach: Number.isFinite(w) ? w : 0,
        category,
        flags: { laptop: security === "laptop", liquid: security === "liquid" },
      });
      if (next === "pack") {
        router.navigate({ pathname: "/screens/pack", params: { tripId: params.tripId } });
      } else if (fromPhoto) {
        router.replace({ pathname: "/screens/takephoto", params: { tripId: params.tripId } });
      } else {
        setName("");
        setCategory("other");
        setCategoryTouched(false);
        setQty(1);
        setWeight("");
        setWeightTouched(false);
        setSecurity("none");
        setSecurityTouched(false);
      }
    } catch (e) {
      console.warn("addItem failed", e);
      setError("Couldn't save the item. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const secNote = fromPhoto && /bottle|flask|thermos/i.test(name)
    ? "Empty bottles can stay packed. Full ones count as liquid."
    : security === "none"
      ? "Doesn't need to come out at security."
      : "Packed where you can reach it at security.";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 14 }} keyboardShouldPersistTaps="handled">
        <FlowHeader title={fromPhoto ? "Check item" : "New item"} />

        <View style={{ backgroundColor: C.card, borderRadius: 18, padding: 12, flexDirection: "row", gap: 14 }}>
          {fromPhoto ? (
            <View style={{ width: 96, gap: 4 }}>
              <Image source={{ uri: params.photoUri }} accessibilityLabel="Your photo" style={{ width: 96, height: 116, borderRadius: 12, backgroundColor: "#DCE3DE" }} contentFit="cover" />
              <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ height: 32, alignItems: "center", justifyContent: "center" }}>
                <T w={600} size={13} color={C.primaryText}>Retake</T>
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add a photo instead"
              onPress={() => router.replace({ pathname: "/screens/takephoto", params: { tripId: params.tripId } })}
              style={{ width: 96, height: 116, borderRadius: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.dashed, backgroundColor: "#F7F9F7", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Camera size={18} color={C.primaryText} />
              <T w={600} size={12.5} color={C.primaryText}>Add photo</T>
            </Pressable>
          )}
          <View style={{ flex: 1, gap: 4, paddingTop: 4 }}>
            <T w={600} size={12.5} color={C.muted}>Name</T>
            <Input
              value={name}
              onChangeText={onName}
              placeholder="e.g. Phone charger"
              multiline
              maxLength={60}
              accessibilityLabel="Item name"
              autoFocus={!fromPhoto}
              style={{ borderWidth: 0, paddingHorizontal: 0, height: undefined, minHeight: 52, fontSize: 20, fontFamily: "IBMPlexSans_700Bold", textAlignVertical: "top", outlineStyle: "none" } as object}
            />
            {fromPhoto && (
              <View style={{ alignSelf: "flex-start", backgroundColor: C.mintSoft, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, marginTop: "auto" }}>
                <T w={600} size={11.5} color={C.primaryText}>Filled from photo</T>
              </View>
            )}
          </View>
        </View>

        <View style={{ backgroundColor: C.card, borderRadius: 18, paddingHorizontal: 14 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: typeOpen }} onPress={() => setTypeOpen((o) => !o)}>
            <Row label="Type" first>
              <T w={600} size={15}>{cap(category)}</T>
              {typeOpen ? <ChevronUp size={18} color={C.dashed} /> : <ChevronDown size={18} color={C.dashed} />}
            </Row>
          </Pressable>
          {typeOpen && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 12 }}>
              {CATEGORIES.map((c) => {
                const on = c === category;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      setCategory(c);
                      setCategoryTouched(true);
                      setTypeOpen(false);
                      if (c === "clothes" && !size) setSize("M");
                    }}
                    style={{ width: "31%", height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: on ? 1.5 : 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.mint : C.card }}
                  >
                    <T w={on ? 700 : 500} size={14} color={on ? C.inkStrong : C.ink}>{cap(c)}</T>
                  </Pressable>
                );
              })}
            </View>
          )}
          {category === "clothes" && (
            <Row label="Size">
              <View style={{ flexDirection: "row", gap: 4 }}>
                {SIZES.map((s) => (
                  <Pressable key={s} accessibilityRole="radio" accessibilityState={{ checked: s === size }} onPress={() => setSize(s)} style={{ minWidth: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: s === size ? C.mint : "transparent" }}>
                    <T w={s === size ? 700 : 500} size={13}>{s}</T>
                  </Pressable>
                ))}
              </View>
            </Row>
          )}
          <Row label="How many">
            <View style={{ flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: C.border, borderRadius: 10, height: 36 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Fewer" onPress={() => setQty((q) => Math.max(1, q - 1))} style={{ width: 40, height: 34, alignItems: "center", justifyContent: "center" }}>
                <Minus size={16} color={C.ink} />
              </Pressable>
              <T w={600} size={15} style={{ width: 24, textAlign: "center" }}>{qty}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={() => setQty((q) => q + 1)} style={{ width: 40, height: 34, alignItems: "center", justifyContent: "center" }}>
                <Plus size={16} color={C.ink} />
              </Pressable>
            </View>
          </Row>
          <Row label={qty > 1 ? "Weight each" : "Weight"}>
            <Input
              value={shownWeight}
              onChangeText={(t) => {
                setWeight(t);
                setWeightTouched(true);
              }}
              keyboardType="decimal-pad"
              accessibilityLabel="Weight in pounds"
              style={{ width: 70, height: 36, borderRadius: 10, textAlign: "right", paddingHorizontal: 10, fontSize: 15, fontFamily: "IBMPlexSans_600SemiBold" }}
            />
            <T size={15} color={C.muted}>lb</T>
          </Row>
        </View>

        <View style={{ backgroundColor: C.card, borderRadius: 18, padding: 14, gap: 10 }}>
          <T w={600} size={15}>At airport security</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 4, backgroundColor: "#EEF1EE", borderRadius: 12, padding: 4 }}>
            {SECURITY.map((s) => {
              const on = s.key === security;
              return (
                <Pressable
                  key={s.key}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    setSecurity(s.key);
                    setSecurityTouched(true);
                  }}
                  style={{ flex: 1, height: 40, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.card : "transparent" }}
                >
                  <T w={on ? 700 : 500} size={13} color={on ? C.inkStrong : C.label}>{s.label}</T>
                </Pressable>
              );
            })}
          </View>
          <T size={13} color={C.muted}>{secNote}</T>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: 8, gap: 2 }}>
        {error && <T size={14} color={C.danger} style={{ textAlign: "center", marginBottom: 6 }}>{error}</T>}
        <Button label="Add to trip" onPress={() => save("pack")} busy={saving} />
        <Button
          kind="text"
          label={fromPhoto ? "Add and photograph the next" : "Add and type the next"}
          icon={fromPhoto ? <Camera size={18} color={C.primaryText} /> : undefined}
          onPress={() => save("again")}
          disabled={saving}
        />
      </View>
    </SafeAreaView>
  );
}
