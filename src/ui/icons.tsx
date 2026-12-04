// Lucide icons for items, picked from the item's name, flags and category.
// (Written with help from Claude, Anthropic.)
import {
  FileText,
  Droplet,
  Footprints,
  Laptop,
  Moon,
  Package,
  Plug,
  Shirt,
} from "lucide-react-native";

import { C } from "./theme";

type IconItem = {
  name: string;
  category?: string;
  flags?: { laptop?: boolean; liquid?: boolean };
};

type IconKind = "laptop" | "plug" | "moon" | "doc" | "drop" | "shirt" | "shoe" | "box";

function iconKind(item: IconItem): IconKind {
  const n = item.name.toLowerCase();
  if (item.flags?.laptop) return "laptop";
  if (/charger|cable|plug|adapter/.test(n)) return "plug";
  if (/pajama|pyjama|pj/.test(n)) return "moon";
  if (/passport|ticket|\bid\b|document/.test(n)) return "doc";
  if (item.flags?.liquid) return "drop";
  switch (item.category) {
    case "clothes":
      return "shirt";
    case "shoes":
      return "shoe";
    case "toiletries":
      return "drop";
    case "electronics":
      return "plug";
    case "documents":
      return "doc";
    default:
      return "box";
  }
}

export function ItemIcon({ item, size = 14, color = C.ink }: { item: IconItem; size?: number; color?: string }) {
  const p = { size, color, strokeWidth: 2 };
  switch (iconKind(item)) {
    case "laptop":
      return <Laptop {...p} />;
    case "plug":
      return <Plug {...p} />;
    case "moon":
      return <Moon {...p} />;
    case "doc":
      return <FileText {...p} />;
    case "drop":
      return <Droplet {...p} />;
    case "shirt":
      return <Shirt {...p} />;
    case "shoe":
      return <Footprints {...p} />;
    default:
      return <Package {...p} />;
  }
}
