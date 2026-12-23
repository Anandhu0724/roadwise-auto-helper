// The live speed as an instrument: ticks around a dial, lit up to the needle.
import { View } from "react-native";
import Svg, { Line } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";

const SIZE = 280;
const TICKS = 61;
const SWEEP = 250;
const TOP_SPEED = 180;

export function SpeedDial({ speedKmh, live }: { speedKmh: number; live: boolean }) {
  const c = useThemeColors();
  const speed = Math.round(speedKmh);
  const lit = Math.round((Math.min(speed, TOP_SPEED) / TOP_SPEED) * (TICKS - 1));
  return (
    <View
      accessibilityLabel={live ? `Speed ${speed} kilometres per hour` : "Speedometer, not recording"}
      className="self-center"
      style={{ width: SIZE, height: SIZE }}
    >
      <Svg width={SIZE} height={SIZE}>
        {Array.from({ length: TICKS }, (_, i) => {
          const angle = ((-SWEEP / 2 + (i / (TICKS - 1)) * SWEEP - 90) * Math.PI) / 180;
          const major = i % 10 === 0;
          const inner = major ? 108 : 118;
          return (
            <Line
              key={i}
              x1={SIZE / 2 + Math.cos(angle) * inner}
              y1={SIZE / 2 + Math.sin(angle) * inner}
              x2={SIZE / 2 + Math.cos(angle) * 134}
              y2={SIZE / 2 + Math.sin(angle) * 134}
              stroke={live && speed > 0 && i <= lit ? c.primary : c.border}
              strokeWidth={major ? 4 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text
          className="font-display text-[104px] leading-[120px]"
          style={{ color: live ? c.foreground : c.mutedForeground, fontVariant: ["tabular-nums"] }}
        >
          {live ? speed : 0}
        </Text>
        <Text className="font-cond text-[17px] text-muted-foreground">km/h</Text>
      </View>
    </View>
  );
}
