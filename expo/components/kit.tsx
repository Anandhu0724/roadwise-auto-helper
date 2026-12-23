// AutomatA's parts: chrome-edged panels, buttons, plates, status marks and timelines.
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, View, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { chrome, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** A glass panel: a faint light catching its top edge. */
export function Panel({ children, className, style }: { children: ReactNode; className?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      className={cn("overflow-hidden rounded-card bg-card p-inset", className)}
      style={[{ borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", borderTopColor: "rgba(255,255,255,0.18)" }, style]}
    >
      {children}
    </View>
  );
}

/** A brushed-chrome hairline, used under titles. */
export function ChromeRule({ width = 56 }: { width?: number }) {
  return (
    <LinearGradient
      colors={chrome}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ width, height: 3, borderRadius: 2 }}
    />
  );
}

type Tone = "primary" | "amber" | "quiet" | "danger";

export function Action({
  label,
  onPress,
  tone = "primary",
  busy = false,
  disabled = false,
  icon,
  className,
}: {
  label: string;
  onPress: () => void;
  tone?: Tone;
  busy?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
}) {
  const c = useThemeColors();
  const surface = {
    primary: "bg-primary",
    amber: "bg-amber",
    quiet: "bg-secondary",
    danger: "bg-secondary",
  }[tone];
  const ink = {
    primary: "text-primary-foreground",
    amber: "text-background",
    quiet: "text-foreground",
    danger: "text-destructive",
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "min-h-[50px] flex-row items-center justify-center gap-stack rounded-control px-inset active:opacity-80",
        surface,
        disabled && "opacity-40",
        className,
      )}
    >
      {busy ? <ActivityIndicator color={tone === "amber" ? c.background : c.foreground} /> : icon}
      <Text className={cn("font-semi text-[17px]", ink)}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-item active:opacity-80",
        selected ? "bg-primary" : "bg-secondary",
      )}
    >
      <Text className={cn("font-medium text-[15px]", selected ? "text-primary-foreground" : "text-foreground")}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A number plate: how vehicles are picked everywhere in the app. */
export function Plate({
  number,
  selected,
  onPress,
}: {
  number: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Vehicle ${number}`}
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className="min-h-[44px] justify-center active:opacity-80"
    >
      <View
        style={{
          flexDirection: "row",
          borderRadius: 8,
          borderWidth: 2,
          borderColor: selected ? c.electric : "transparent",
          padding: 2,
          opacity: selected ? 1 : 0.5,
        }}
      >
        <View style={{ backgroundColor: c.primary, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, width: 8 }} />
        <View
          style={{ backgroundColor: c.foreground, borderTopRightRadius: 4, borderBottomRightRadius: 4 }}
          className="px-stack"
        >
          <Text className="font-display text-[20px] leading-[28px] tracking-[1px] text-background">{number}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export function PlateRow({
  vehicles,
  selectedId,
  onSelect,
  onAdd,
}: {
  vehicles: { id: string; licensePlate: string }[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  onAdd?: () => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, alignItems: "center" }}
      style={{ flexGrow: 0 }}
    >
      {vehicles.map((v) => (
        <Plate key={v.id} number={v.licensePlate} selected={v.id === selectedId} onPress={() => onSelect(v.id)} />
      ))}
      {onAdd ? <Chip label="+ Add" selected={false} onPress={onAdd} /> : null}
    </ScrollView>
  );
}

export const SEVERITY = {
  safe: { label: "Safe to Drive", tone: "electric" },
  caution: { label: "Drive with Caution", tone: "amber" },
  stop: { label: "Stop Immediately", tone: "destructive" },
} as const;

export function severityInfo(severity: string) {
  return SEVERITY[severity as keyof typeof SEVERITY] ?? SEVERITY.caution;
}

export function SeverityBadge({ severity, large = false }: { severity: string; large?: boolean }) {
  const c = useThemeColors();
  const info = severityInfo(severity);
  const color = c[info.tone];
  return (
    <View
      className={cn("flex-row items-center gap-stack self-start rounded-full", large ? "px-inset py-stack" : "px-stack py-inline")}
      style={{ borderWidth: 1.5, borderColor: color, backgroundColor: `${color}22` }}
    >
      <View style={{ width: large ? 10 : 7, height: large ? 10 : 7, borderRadius: 5, backgroundColor: color }} />
      <Text className={cn("font-semi", large ? "text-[17px]" : "text-[13px]")} style={{ color }}>
        {info.label}
      </Text>
    </View>
  );
}

/** A four-step road: where a request has got to. */
export function Timeline({ steps, current }: { steps: string[]; current: number }) {
  const c = useThemeColors();
  return (
    <View
      accessibilityLabel={`Status: ${steps[current] ?? ""}, step ${current + 1} of ${steps.length}`}
      className="flex-row"
    >
      {steps.map((step, i) => {
        const done = i <= current;
        return (
          <View key={step} className="flex-1 items-center">
            <View className="w-full flex-row items-center">
              <View style={{ flex: 1, height: 3, backgroundColor: i === 0 ? "transparent" : done ? c.electric : c.border }} />
              <View
                style={{
                  width: i === current ? 18 : 12,
                  height: i === current ? 18 : 12,
                  borderRadius: 9,
                  backgroundColor: done ? c.electric : c.border,
                  borderWidth: i === current ? 4 : 0,
                  borderColor: "rgba(105,164,255,0.3)",
                }}
              />
              <View
                style={{ flex: 1, height: 3, backgroundColor: i === steps.length - 1 ? "transparent" : i < current ? c.electric : c.border }}
              />
            </View>
            <Text
              className={cn("mt-inline w-full text-center text-[13px]", i === current ? "font-semi text-foreground" : "text-muted-foreground")}
            >
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Panel className="items-start gap-item">
      <Text>Couldn't load {what}. Check your connection.</Text>
      <Action label="Try again" tone="quiet" onPress={onRetry} />
    </Panel>
  );
}

export function Skeleton({ height }: { height: number }) {
  return <View className="rounded-card bg-muted opacity-60" style={{ height }} />;
}
