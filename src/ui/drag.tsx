// Press-and-hold to drag an item chip onto a pocket or layer.
// DragArea wraps the screen part that holds chips and drop zones; it draws the floating
// chip and tells the screen where an item was dropped. Tapping a chip still works.
// (Written with help from Claude, Anthropic.)
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";

import type { Placement } from "@/lib/autoPack";
import type { PackedItem } from "@/services/items";

type Rect = { x: number; y: number; w: number; h: number };
/** The part of a mounted View we use (React Native 0.88 types refs as host elements). */
export type MeasurableNode = {
  measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void;
};
/** placement null = "Not packed" (take it out of the bag). */
type Zone = { placement: Placement | null; node: MeasurableNode | null };

type DragState = { item: PackedItem; x: number; y: number; over: string | null };

type Ctx = {
  register: (key: string, placement: Placement | null, node: MeasurableNode | null) => void;
  start: (item: PackedItem, x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: (x: number, y: number, canceled: boolean) => void;
  over: string | null;
  draggingId: string | null;
};

const DragCtx = createContext<Ctx | null>(null);

const measure = (node: MeasurableNode | null) =>
  new Promise<Rect | null>((resolve) => {
    if (!node) return resolve(null);
    node.measureInWindow((x, y, w, h) => resolve({ x, y, w, h }));
  });

type AreaProps = {
  children: ReactNode;
  onDrop: (item: PackedItem, placement: Placement | null) => void;
  style?: StyleProp<ViewStyle>;
  /** Turn the parent ScrollView off while dragging so it doesn't scroll instead. */
  onDraggingChange?: (dragging: boolean) => void;
  /** Draws the floating chip (the same chip the list uses). */
  renderGhost: (item: PackedItem) => ReactNode;
};

export function DragArea({ children, onDrop, onDraggingChange, renderGhost, style }: AreaProps) {
  const zones = useRef(new Map<string, Zone>());
  const rects = useRef(new Map<string, Rect>());
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const root = useRef<MeasurableNode | null>(null);
  const [drag, setDragState] = useState<DragState | null>(null);
  // Mirror of `drag` for event handlers, so drop logic never runs inside a state update.
  const dragRef = useRef<DragState | null>(null);
  const setDrag = (d: DragState | null) => {
    dragRef.current = d;
    setDragState(d);
  };

  const zoneAt = (x: number, y: number) => {
    for (const [key, r] of rects.current) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return key;
    }
    return null;
  };

  const register = useCallback((key: string, placement: Placement | null, node: MeasurableNode | null) => {
    if (node) zones.current.set(key, { placement, node });
    else zones.current.delete(key);
  }, []);

  const start = useCallback(
    async (item: PackedItem, x: number, y: number) => {
      onDraggingChange?.(true);
      setDrag({ item, x, y, over: null });
      // Let drop zones that appear only while dragging (e.g. "Drop here to unpack") mount first.
      await new Promise((r) => setTimeout(r, 60));
      const [o, ...measured] = await Promise.all([
        measure(root.current),
        ...[...zones.current.entries()].map(async ([key, z]) => [key, await measure(z.node)] as const),
      ]);
      if (o) setOrigin({ x: (o as Rect).x, y: (o as Rect).y });
      rects.current = new Map(
        (measured as (readonly [string, Rect | null])[]).filter(([, r]) => r).map(([k, r]) => [k, r!]),
      );
    },
    [onDraggingChange],
  );

  const move = useCallback((x: number, y: number) => {
    const d = dragRef.current;
    if (d) setDrag({ ...d, x, y, over: zoneAt(x, y) });
  }, []);

  const end = useCallback(
    (x: number, y: number, canceled: boolean) => {
      const d = dragRef.current;
      setDrag(null);
      onDraggingChange?.(false);
      if (d && !canceled) {
        const key = zoneAt(x, y);
        const zone = key ? zones.current.get(key) : undefined;
        if (zone) onDrop(d.item, zone.placement);
      }
    },
    [onDrop, onDraggingChange],
  );

  const value = useMemo(
    () => ({ register, start, move, end, over: drag?.over ?? null, draggingId: drag?.item.id ?? null }),
    [register, start, move, end, drag?.over, drag?.item.id],
  );

  return (
    <DragCtx.Provider value={value}>
      <View ref={(n) => { root.current = n as unknown as MeasurableNode | null; }} collapsable={false} style={style}>
        {children}
        {drag && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: drag.x - origin.x - 40,
              top: drag.y - origin.y - 40,
              zIndex: 20,
              elevation: 8,
              shadowColor: "#000",
              shadowOpacity: 0.18,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 4 },
              transform: [{ scale: 1.08 }],
            }}
          >
            {renderGhost(drag.item)}
          </View>
        )}
      </View>
    </DragCtx.Provider>
  );
}

/** Makes a chip draggable (press and hold ~0.25s, then move). */
export function Draggable({ item, children }: { item: PackedItem; children: ReactNode }) {
  const ctx = useContext(DragCtx);
  const pan = usePanGesture({
    activateAfterLongPress: 250,
    runOnJS: true,
    enabled: !!ctx,
    onActivate: (e) => ctx?.start(item, e.absoluteX, e.absoluteY),
    onUpdate: (e) => ctx?.move(e.absoluteX, e.absoluteY),
    onDeactivate: (e) => ctx?.end(e.absoluteX, e.absoluteY, e.canceled),
  });
  const faded = ctx?.draggingId === item.id;
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ opacity: faded ? 0.3 : 1, maxWidth: "100%" }}>
        {children}
      </View>
    </GestureDetector>
  );
}

/** Registers a drop zone and says whether a dragged item is over it. */
export function useDropZone(key: string, placement: Placement | null) {
  const ctx = useContext(DragCtx);
  const ref = useCallback(
    (node: unknown) => {
      ctx?.register(key, placement, node as MeasurableNode | null);
    },
    // placement is stable per key
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ctx?.register, key],
  );
  return { ref, active: !!ctx?.draggingId && ctx.over === key, dragging: !!ctx?.draggingId };
}

/** True while any item is being dragged inside the surrounding DragArea. */
export function useIsDragging() {
  return !!useContext(DragCtx)?.draggingId;
}
