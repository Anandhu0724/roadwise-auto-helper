// What both 3D hosts share: drag to turn, and the three tappable hotspots that ride on the vehicle.
import { SymbolView, type SFSymbol, type AndroidSymbol } from "expo-symbols";
import { useRef, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { AREA_NAMES, type Area, type Level } from "@/lib/health";
import type { ScreenPoint, StageSpin } from "@/lib/stage";
import { useThemeColors } from "@/lib/theme";

export type AreaInfo = Record<Area, { level: Level; lines: string[] }>;

export type VehicleStageProps = {
  bodyType: string;
  paint: string;
  /** Looks down on the vehicle from above. */
  overhead?: boolean;
  /** Leave out for a preview with no hotspots. */
  areas?: AreaInfo;
  label: string;
};

const ICONS: Record<Area, { ios: SFSymbol; android: AndroidSymbol; web: AndroidSymbol }> = {
  engine: { ios: "engine.combustion", android: "settings", web: "settings" },
  wheels: { ios: "tirepressure", android: "tire_repair", web: "tire_repair" },
  battery: { ios: "bolt.car", android: "battery_charging_full", web: "battery_charging_full" },
};

export function useSpin() {
  const spin = useRef<StageSpin>({ yaw: -0.65, velocity: 0.28, dragging: false });
  const last = useRef(0);
  const gesture = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-14, 14],
    runOnJS: true,
    onActivate: (e) => {
      spin.current.dragging = true;
      last.current = e.translationX;
    },
    onUpdate: (e) => {
      spin.current.yaw += (e.translationX - last.current) * 0.011;
      last.current = e.translationX;
    },
    onDeactivate: (e) => {
      spin.current.velocity = e.velocityX * 0.006;
    },
    onFinalize: () => {
      spin.current.dragging = false;
    },
  });
  return { spin, gesture };
}

export function useHotspotPositions() {
  const x = [useSharedValue(-100), useSharedValue(-100), useSharedValue(-100)];
  const y = [useSharedValue(-100), useSharedValue(-100), useSharedValue(-100)];
  const o = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const place = (points: ScreenPoint[]) => {
    points.forEach((p, i) => {
      x[i]!.value = p.x;
      y[i]!.value = p.y;
      o[i]!.value = p.front ? 1 : 0.4;
    });
  };
  return { x, y, o, place };
}

function Dot({
  area,
  x,
  y,
  opacity,
  level,
  open,
  onPress,
}: {
  area: Area;
  x: SharedValue<number>;
  y: SharedValue<number>;
  opacity: SharedValue<number>;
  level: Level;
  open: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  const color = level === "bad" ? c.destructive : level === "watch" ? c.amber : c.signal;
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: x.value - 22 }, { translateY: y.value - 22 }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${AREA_NAMES[area]} status`}
        onPress={onPress}
        className="h-[44px] w-[44px] items-center justify-center active:opacity-70"
      >
        <View
          className="h-[30px] w-[30px] items-center justify-center rounded-full"
          style={{ backgroundColor: open ? color : "rgba(11,11,13,0.82)", borderWidth: 1.5, borderColor: color }}
        >
          <SymbolView name={ICONS[area]} size={16} tintColor={open ? c.background : color} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** The canvas area with its drag gesture, hotspots and the status popover. */
export function StageFrame({
  areas,
  label,
  positions,
  gesture,
  children,
}: {
  areas: AreaInfo | undefined;
  label: string;
  positions: ReturnType<typeof useHotspotPositions>;
  gesture: ReturnType<typeof usePanGesture>;
  children: ReactNode;
}) {
  const c = useThemeColors();
  const [open, setOpen] = useState<Area | null>(null);
  const info = open && areas ? areas[open] : null;
  return (
    <View className="flex-1">
      <GestureDetector gesture={gesture}>
        <View className="flex-1" accessibilityLabel={label} collapsable={false}>
          {children}
        </View>
      </GestureDetector>
      {areas
        ? (["engine", "wheels", "battery"] as const).map((area, i) => (
            <Dot
              key={area}
              area={area}
              x={positions.x[i]!}
              y={positions.y[i]!}
              opacity={positions.o[i]!}
              level={areas[area].level}
              open={open === area}
              onPress={() => {
                tick();
                setOpen((o) => (o === area ? null : area));
              }}
            />
          ))
        : null}
      {open && info ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close status"
          onPress={() => setOpen(null)}
          className="absolute bottom-stack left-margin right-margin rounded-card p-inset"
          style={{ backgroundColor: "rgba(26,26,30,0.95)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }}
        >
          <View className="flex-row items-center justify-between gap-item">
            <Text className="flex-1 font-semi">{AREA_NAMES[open]}</Text>
            <Text
              className="font-cond text-[15px]"
              style={{ color: info.level === "bad" ? c.destructive : info.level === "watch" ? c.amber : c.signal }}
            >
              {info.level === "bad" ? "Act now" : info.level === "watch" ? "Check soon" : "All good"}
            </Text>
          </View>
          {info.lines.slice(0, 3).map((line, i) => (
            <Text key={i} variant="caption" className="mt-inline" numberOfLines={2}>
              {line}
            </Text>
          ))}
        </Pressable>
      ) : null}
    </View>
  );
}
