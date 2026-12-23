// Paint colour: factory shades, a hue and shade strip for anything else, and the hex code itself.
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState } from "react";
import { Pressable, View, type GestureResponderEvent } from "react-native";

import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";

const SHADES = [
  ["Pearl white", "#e9ecef"],
  ["Silver", "#a7adb5"],
  ["Graphite", "#4a4f57"],
  ["Midnight black", "#14161a"],
  ["Electric blue", "#1f6bff"],
  ["Racing red", "#c1121f"],
  ["Sunset orange", "#e8690b"],
  ["Forest green", "#1f6f4a"],
] as const;

const HUES = ["#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ff0000"] as const;

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function hueOf(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return 215;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function Strip({
  label,
  colors,
  onPick,
}: {
  label: string;
  colors: readonly [string, string, ...string[]];
  onPick: (share: number) => void;
}) {
  const width = useRef(1);
  const pick = (e: GestureResponderEvent) =>
    onPick(Math.max(0, Math.min(1, e.nativeEvent.locationX / width.current)));
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      onLayout={(e) => (width.current = e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={pick}
      onResponderMove={pick}
      className="min-h-[44px] justify-center"
    >
      <View pointerEvents="none">
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 24, borderRadius: 12 }} />
      </View>
    </View>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const c = useThemeColors();
  const [draft, setDraft] = useState<string | null>(null);
  const [hue, setHue] = useState(() => hueOf(value));
  const set = (hex: string) => {
    setDraft(null);
    onChange(hex);
  };
  return (
    <View className="gap-stack">
      <View className="flex-row flex-wrap gap-stack">
        {SHADES.map(([name, hex]) => (
          <Pressable
            key={hex}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: value.toLowerCase() === hex }}
            onPress={() => {
              tick();
              setHue(hueOf(hex));
              set(hex);
            }}
            className="h-[44px] w-[44px] items-center justify-center active:opacity-70"
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: hex,
                borderWidth: value.toLowerCase() === hex ? 3 : 1,
                borderColor: value.toLowerCase() === hex ? c.electric : "rgba(255,255,255,0.25)",
              }}
            />
          </Pressable>
        ))}
      </View>
      <Strip
        label="Hue"
        colors={HUES}
        onPick={(share) => {
          const next = share * 360;
          setHue(next);
          set(hslToHex(next, 0.75, 0.45));
        }}
      />
      <Strip
        label="Light to dark"
        colors={[hslToHex(hue, 0.75, 0.85), hslToHex(hue, 0.75, 0.45), hslToHex(hue, 0.75, 0.1)]}
        onPick={(share) => set(hslToHex(hue, 0.75, 0.85 - share * 0.75))}
      />
      <View className="flex-row items-center gap-item">
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: value }} />
        <Text variant="caption">Hex</Text>
        <Input
          accessibilityLabel="Paint colour hex code"
          className="flex-1"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={7}
          value={draft ?? value}
          onChangeText={(text) => {
            const next = text.startsWith("#") ? text : `#${text}`;
            if (/^#[0-9a-f]{6}$/i.test(next)) {
              setHue(hueOf(next));
              set(next.toLowerCase());
            } else {
              setDraft(text);
            }
          }}
          onBlur={() => setDraft(null)}
        />
      </View>
    </View>
  );
}
