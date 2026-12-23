// The health score as an instrument: ticks around a dial, lit up to the score.
import { View } from "react-native";
import Svg, { Line } from "react-native-svg";

import { Text } from "@/components/ui/Text";
import type { Level } from "@/lib/health";
import { useThemeColors } from "@/lib/theme";

const SIZE = 150;
const TICKS = 41;
const SWEEP = 260;

export function HealthGauge({ score, level }: { score: number; level: Level }) {
  const c = useThemeColors();
  const color = level === "bad" ? c.destructive : level === "watch" ? c.amber : c.electric;
  const lit = Math.round((score / 100) * (TICKS - 1));
  return (
    <View accessibilityLabel={`Vehicle health ${score} percent`} style={{ width: SIZE, height: SIZE }}>
      <Svg width={SIZE} height={SIZE}>
        {Array.from({ length: TICKS }, (_, i) => {
          const angle = ((-SWEEP / 2 + (i / (TICKS - 1)) * SWEEP - 90) * Math.PI) / 180;
          const major = i % 10 === 0;
          const inner = major ? 56 : 61;
          return (
            <Line
              key={i}
              x1={SIZE / 2 + Math.cos(angle) * inner}
              y1={SIZE / 2 + Math.sin(angle) * inner}
              x2={SIZE / 2 + Math.cos(angle) * 72}
              y2={SIZE / 2 + Math.sin(angle) * 72}
              stroke={i <= lit && score > 0 ? color : c.border}
              strokeWidth={major ? 3.5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text className="font-display text-[48px] leading-[56px]" style={{ color }}>
          {score}
          <Text className="font-cond text-[20px]" style={{ color }}>
            %
          </Text>
        </Text>
        <Text className="text-[13px] text-muted-foreground">health</Text>
      </View>
    </View>
  );
}
