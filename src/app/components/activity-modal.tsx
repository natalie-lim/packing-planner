import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { itemLabel } from "@/lib/placement";
import { SLOTS, type Activity, type Slot } from "@/services/activities";
import type { PackedItem } from "@/services/items";

type Props = {
  /** Present when editing; omitted when adding. */
  initial?: Activity;
  items: PackedItem[];
  saving: boolean;
  error: string | null;
  onSave: (value: { title: string; slot: Slot; itemIds: string[] }) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** Add / edit an activity. Mount it only while open so its form state starts fresh. */
export function ActivityModal({
  initial,
  items,
  saving,
  error,
  onSave,
  onDelete,
  onClose,
}: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slot, setSlot] = useState<Slot>(initial?.slot ?? "morning");
  const [itemIds, setItemIds] = useState<string[]>(initial?.itemIds ?? []);
  const [formError, setFormError] = useState<string | null>(null);

  const toggle = (id: string) =>
    setItemIds((ids) =>
      ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
    );

  const save = () => {
    if (!title.trim()) {
      setFormError("Enter a name for this activity.");
      return;
    }
    setFormError(null);
    onSave({ title, slot, itemIds });
  };

  const shownError = formError ?? error;

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!saving) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-black/35"
      >
        <View className="max-h-[90%] gap-5 rounded-t-[32px] bg-[#f4f6f3] px-6 pb-8 pt-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-3xl font-bold text-[#1a3d32]">
              {initial ? "Edit activity" : "Add activity"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              disabled={saving}
              onPress={onClose}
              className="h-12 w-12 items-center justify-center rounded-xl bg-[#e8f1ea] active:opacity-70"
            >
              <Text className="text-2xl text-[#1a3d32]">×</Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerClassName="gap-5"
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-2">
              <Text className="text-base font-bold text-[#1a3d32]">
                Activity
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Flight, dinner, hike…"
                placeholderTextColor="#8b9b91"
                maxLength={60}
                className="rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-4 text-lg text-[#1a3d32]"
              />
            </View>

            <View className="gap-2">
              <Text className="text-base font-bold text-[#1a3d32]">
                When
              </Text>
              <View className="flex-row rounded-3xl bg-[#e3e8e2] p-1.5">
                {SLOTS.map((s) => (
                  <Pressable
                    key={s.key}
                    onPress={() => setSlot(s.key)}
                    className={`flex-1 items-center rounded-2xl py-3 ${
                      s.key === slot ? "bg-[#1a7259]" : ""
                    }`}
                  >
                    <Text
                      className={`text-base ${
                        s.key === slot
                          ? "font-bold text-white"
                          : "text-[#6b8577]"
                      }`}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-base font-bold text-[#1a3d32]">
                Items needed
              </Text>
              {items.length === 0 ? (
                <Text className="text-base text-[#6b8577]">
                  Add items on the Pack tab first, then pick them here.
                </Text>
              ) : (
                <View className="flex-row flex-wrap gap-2">
                  {items.map((item) => {
                    const on = itemIds.includes(item.id);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => toggle(item.id)}
                        className={`rounded-xl px-4 py-2 ${
                          on ? "bg-[#1a7259]" : "bg-[#dfece3]"
                        }`}
                      >
                        <Text
                          className={
                            on ? "font-bold text-white" : "text-[#1a3d32]"
                          }
                        >
                          {itemLabel(item)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {shownError && (
            <Text className="text-center text-base text-[#8a5a1c]">
              {shownError}
            </Text>
          )}

          <Pressable
            disabled={saving}
            onPress={save}
            className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80 disabled:opacity-50"
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-xl font-bold text-white">
                {initial ? "Save changes" : "Add activity"}
              </Text>
            )}
          </Pressable>
          {onDelete && (
            <Pressable
              disabled={saving}
              onPress={onDelete}
              className="items-center active:opacity-70"
            >
              <Text className="text-base text-[#8a5a1c]">Delete activity</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
