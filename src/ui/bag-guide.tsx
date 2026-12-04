// "What's where?" sheet: a simple 3D drawing of the bag with numbered parts,
// plus a switch for bags without a front pocket. (Written with help from Claude, Anthropic.)
import { Switch, View } from "react-native";
import Svg, { Circle, Path, Rect, Text as SvgText } from "react-native-svg";

import { Button } from "./buttons";
import { Sheet } from "./sheet";
import { T } from "./text";
import { C, F } from "./theme";

function Badge({ x, y, n }: { x: number; y: number; n: string }) {
  return (
    <>
      <Circle cx={x} cy={y} r={11} fill={C.ink} />
      <SvgText x={x} y={y + 4.5} textAnchor="middle" fontFamily={F[700]} fontSize={13} fontWeight="700" fill="#FFFFFF">
        {n}
      </SvgText>
    </>
  );
}

function ClosedBag() {
  return (
    <Svg width={140} height={160} viewBox="0 0 140 160" accessibilityLabel="Closed suitcase with a pocket on the outside front, marked 1">
      <Path d="M52 30V8h36v22" fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" />
      <Path d="M110 34 124 24v100l-14 10Z" fill="#DCE3DE" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M30 34 44 24h80l-14 10Z" fill="#E9EEEA" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Rect x={24} y={34} width={86} height={104} rx={10} fill="#FFFFFF" stroke={C.ink} strokeWidth={1.5} />
      <Rect x={36} y={54} width={62} height={70} rx={7} fill={C.sand} stroke={C.sandBorder} strokeWidth={1.5} />
      <Path d="M40 61h54" stroke={C.sandBorder} strokeWidth={1.2} strokeDasharray="3 3" />
      <Circle cx={34} cy={145} r={5} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <Circle cx={100} cy={145} r={5} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <Badge x={67} y={92} n="1" />
    </Svg>
  );
}

function OpenBag() {
  return (
    <Svg width={186} height={160} viewBox="0 0 186 160" accessibilityLabel="Open suitcase: zip pocket inside the lid marked 2, main compartment with top, middle and bottom layers marked 3">
      <Path d="M46 92 50 14h126l-4 78Z" fill="#FFFFFF" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M58 84 61 24h104l-3 60Z" fill={C.sand} stroke={C.sandBorder} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M63 31h99" stroke={C.sandBorder} strokeWidth={1.2} strokeDasharray="3 3" />
      <Path d="M14 112 46 92h126l-32 20Z" fill="#E9EEEA" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M140 112 172 92v38l-32 20Z" fill="#DCE3DE" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
      <Rect x={14} y={112} width={126} height={13} fill="#D3E6D8" />
      <Rect x={14} y={125} width={126} height={13} fill="#B9D4C1" />
      <Rect x={14} y={138} width={126} height={12} fill="#9DC0A9" />
      <Rect x={14} y={112} width={126} height={38} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <SvgText x={20} y={122} fontFamily={F[600]} fontSize={9} fontWeight="600" fill={C.inkStrong}>Top</SvgText>
      <SvgText x={20} y={135} fontFamily={F[600]} fontSize={9} fontWeight="600" fill={C.inkStrong}>Middle</SvgText>
      <SvgText x={20} y={147.5} fontFamily={F[600]} fontSize={9} fontWeight="600" fill={C.inkStrong}>Bottom</SvgText>
      <Badge x={112} y={54} n="2" />
      <Badge x={122} y={131} n="3" />
    </Svg>
  );
}

const PARTS = [
  { n: "1", name: "Front pocket", desc: "On the outside. Reach it without opening the bag." },
  { n: "2", name: "Lid pocket", desc: "Zip panel inside the lid. First thing you see when you open it." },
  { n: "3", name: "Main", desc: "Packed in layers. Bottom is the hardest to reach." },
];

export function BagGuide({
  hasFront,
  onToggleFront,
  busy,
  onClose,
}: {
  hasFront: boolean;
  onToggleFront: (on: boolean) => void;
  busy?: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet title="Parts of your suitcase" onClose={onClose} footer={<Button label="Got it" onPress={onClose} />}>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 4, backgroundColor: C.bg, borderRadius: 16, paddingVertical: 12 }}>
        <ClosedBag />
        <OpenBag />
      </View>
      <View style={{ gap: 10 }}>
        {PARTS.map((p) => (
          <View key={p.n} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}>
              <T w={700} size={13} color="#FFFFFF">{p.n}</T>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T w={600} size={15}>{p.name}</T>
              <T size={13.5} color={C.muted} style={{ lineHeight: 19 }}>{p.desc}</T>
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: C.line, borderRadius: 14 }}>
        <T w={500} size={15} style={{ flex: 1 }}>My bag has a front pocket</T>
        <Switch
          accessibilityLabel="My bag has a front pocket"
          value={hasFront}
          disabled={busy}
          onValueChange={onToggleFront}
          trackColor={{ true: C.primary, false: C.border }}
        />
      </View>
    </Sheet>
  );
}
