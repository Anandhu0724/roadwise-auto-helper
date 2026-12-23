// The numbered dial under the vehicle: five readings set along a curve, one of them open below.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export type DialItem<K extends string> = {
  key: K;
  label: string;
  value: string;
  tone: "signal" | "amber" | "destructive";
};

const TOP = 34;
const SAG = 30;

/** How far down the curve sits at a point across the dial, 0 to 1. */
const drop = (u: number) => 4 * SAG * u * (1 - u);

export function StatDial<K extends string>({
  items,
  selected,
  onSelect,
}: {
  items: DialItem<K>[];
  selected: K;
  onSelect: (key: K) => void;
}) {
  const c = useThemeColors();
  const [width, setWidth] = useState(0);
  const height = TOP + SAG + 96;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ minHeight: height }}>
      {width > 0 ? (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="dome" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.primary} stopOpacity={0} />
              <Stop offset="1" stopColor={c.primary} stopOpacity={0.42} />
            </LinearGradient>
          </Defs>
          <Path d={`M 0 0 H ${width} V ${TOP} Q ${width / 2} ${TOP + 2 * SAG} 0 ${TOP} Z`} fill="url(#dome)" />
          <Path
            d={`M 0 ${TOP} Q ${width / 2} ${TOP + 2 * SAG} ${width} ${TOP}`}
            stroke={c.primary}
            strokeWidth={2.5}
            fill="none"
          />
          {items.map((item, i) => {
            const u = (i + 0.5) / items.length;
            const on = item.key === selected;
            return (
              <Circle
                key={item.key}
                cx={u * width}
                cy={TOP + drop(u)}
                r={on ? 6 : 3.5}
                fill={on ? c.foreground : c.primary}
                stroke={c.background}
                strokeWidth={on ? 2 : 0}
              />
            );
          })}
        </Svg>
      ) : null}
      <View className="flex-row items-start">
        {items.map((item, i) => {
          const on = item.key === selected;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${item.value}`}
              accessibilityState={{ selected: on }}
              onPress={() => {
                tick();
                onSelect(item.key);
              }}
              className="min-h-[44px] flex-1 items-center active:opacity-70"
              style={{ paddingTop: TOP + drop((i + 0.5) / items.length) + 14 }}
            >
              <Text className={cn("font-cond text-[13px]", on ? "text-ember" : "text-muted-foreground")}>
                {String(i + 1).padStart(2, "0")}
              </Text>
              <Text className="font-display text-[22px] leading-[28px]" style={{ color: c[item.tone] }} numberOfLines={1}>
                {item.value}
              </Text>
              <Text
                className={cn("text-[13px]", on ? "font-semi text-foreground" : "text-muted-foreground")}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <View className="mt-inline h-[3px] w-[28px] rounded-full" style={{ backgroundColor: on ? c.primary : "transparent" }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
