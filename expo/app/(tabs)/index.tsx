// The garage: the chosen vehicle seen from above under its name, a dial of five readings, and SOS within reach.
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Action, LoadError, Panel, PlateRow, Skeleton } from "@/components/kit";
import { Screen, TabTitle } from "@/components/Screen";
import { VehicleStage } from "@/components/stage/VehicleStage";
import { StatDial, type DialItem } from "@/components/StatDial";
import { Text } from "@/components/ui/Text";
import { breakdownsResource, vehiclesResource, type Vehicle } from "@/lib/data";
import { km, shortDay } from "@/lib/format";
import { areaStatus, computeHealth, daysUntil, serviceInterval } from "@/lib/health";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const ACTIVE = ["sent", "accepted", "en_route"];
const SOS_WORDS: Record<string, string> = {
  sent: "SOS Sent",
  accepted: "Mechanic Accepted",
  en_route: "Mechanic En Route",
};

type Reading = "health" | "service" | "odometer" | "papers" | "faults";

/** 24310 reads "24.3k" on the dial; the full figure is in the panel below. */
function compact(value: number): string {
  if (value < 1000) return String(value);
  return value < 100_000 ? `${(value / 1000).toFixed(1)}k` : `${Math.round(value / 1000)}k`;
}

/** The red light the showroom throws down from the top of the screen. */
function RedLight() {
  const c = useThemeColors();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[`${c.primary}8c`, `${c.primary}00`]}
      style={{ position: "absolute", left: 0, right: 0, top: -400, height: 640 }}
    />
  );
}

/** The model name as large as the screen allows, the way a showroom letters its floor. */
function Lettering({ name, width }: { name: string; width: number }) {
  const word = name.trim().toUpperCase();
  // Barlow Condensed Bold capitals average a little over half their size in width.
  const size = Math.round(Math.max(44, Math.min(112, (width - 40) / (Math.max(word.length, 3) * 0.54))));
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      className="px-margin text-center font-display text-foreground"
      style={{ fontSize: size, lineHeight: Math.round(size * 1.16), letterSpacing: -0.5 }}
    >
      {word}
    </Text>
  );
}

export default function GarageScreen() {
  const c = useThemeColors();
  const vehicles = vehiclesResource.useResource();
  const breakdowns = breakdownsResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const active = breakdowns.data?.find((b) => ACTIVE.includes(b.status));
  const [width, setWidth] = useState(0);

  const account = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Account"
      onPress={() => router.push("/account")}
      className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary active:opacity-70"
    >
      <SymbolView name={{ ios: "person.fill", android: "person", web: "person" }} size={22} tintColor={c.foreground} />
    </Pressable>
  );

  const sos = (
    <View className="px-margin">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Breakdown SOS"
        onPress={() => router.push("/sos")}
        className="min-h-[64px] flex-row items-center gap-item rounded-card bg-amber px-inset active:opacity-80"
      >
        <SymbolView {...symbolProps("exclamationmark.triangle")} size={28} tintColor={c.background} />
        <View className="flex-1">
          <Text className="font-display text-[22px] leading-[28px] text-background">
            {active ? SOS_WORDS[active.status] : "Breakdown SOS"}
          </Text>
          <Text className="font-medium text-[13px] text-background">
            {active ? "Tap to follow your request" : "Pin your location and reach a garage"}
          </Text>
        </View>
        <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.background} />
      </Pressable>
    </View>
  );

  return (
    <Screen
      tab
      onRefresh={() => {
        void vehicles.reload();
        void breakdowns.reload();
      }}
    >
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <RedLight />
        <TabTitle title="My Garage" right={account} />
        {vehicles.data === undefined ? (
          <View className="gap-item">
            <View className="px-margin">
              {vehicles.error ? <LoadError what="your garage" onRetry={vehicles.reload} /> : <Skeleton height={340} />}
            </View>
            {sos}
          </View>
        ) : !vehicle ? (
          <View className="gap-item">
            <Lettering name="Your car" width={width} />
            <View style={{ height: 300 }}>
              <VehicleStage overhead bodyType="Sedan" paint="#e10600" label="A sample sedan" />
            </View>
            <View className="gap-stack px-margin">
              <Text className="font-display text-[28px] leading-[34px]">Park your first vehicle</Text>
              <Text variant="caption">Add it once to track its health, record drives and book washes.</Text>
              <Action label="Add vehicle" onPress={() => router.push("/vehicle")} className="mt-stack" />
            </View>
            <View className="mt-group">{sos}</View>
          </View>
        ) : (
          <Garage vehicle={vehicle} vehicles={vehicles.data} sos={sos} width={width} />
        )}
      </View>
    </Screen>
  );
}

function Garage({
  vehicle,
  vehicles,
  sos,
  width,
}: {
  vehicle: Vehicle;
  vehicles: Vehicle[];
  sos: React.ReactNode;
  width: number;
}) {
  const [reading, setReading] = useState<Reading>("health");
  const today = new Date();
  const health = computeHealth(vehicle, today);
  const areas = {
    engine: areaStatus(vehicle, "engine", today),
    wheels: areaStatus(vehicle, "wheels", today),
    battery: areaStatus(vehicle, "battery", today),
  };

  const sinceService = Math.max(0, vehicle.odometerKm - vehicle.lastServiceOdometerKm);
  const toService = serviceInterval(vehicle.bodyType) - sinceService;
  const papers = [vehicle.insuranceExpiry, ...(vehicle.fuelType !== "EV" && vehicle.pucExpiry ? [vehicle.pucExpiry] : [])];
  const soonest = Math.min(...papers.map((date) => daysUntil(date, today)));
  const worstFault = vehicle.openFaults.some((f) => f.severity === "stop")
    ? "destructive"
    : vehicle.openFaults.length
      ? "amber"
      : "signal";

  const items: DialItem<Reading>[] = [
    {
      key: "health",
      label: "Health",
      value: `${health.score}%`,
      tone: health.level === "bad" ? "destructive" : health.level === "watch" ? "amber" : "signal",
    },
    {
      key: "service",
      label: "Service",
      value: toService <= 0 ? "Due" : compact(toService),
      tone: toService <= 0 ? "destructive" : toService <= 1500 ? "amber" : "signal",
    },
    { key: "odometer", label: "Odometer", value: compact(vehicle.odometerKm), tone: "signal" },
    {
      key: "papers",
      label: "Papers",
      value: soonest < 0 ? "Expired" : soonest <= 30 ? `${soonest} d` : "Valid",
      tone: soonest < 0 ? "destructive" : soonest <= 30 ? "amber" : "signal",
    },
    { key: "faults", label: "Faults", value: String(vehicle.openFaults.length), tone: worstFault },
  ];

  return (
    <View>
      <PlateRow
        vehicles={vehicles}
        selectedId={vehicle.id}
        onSelect={selectVehicle}
        onAdd={() => router.push("/vehicle")}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${vehicle.make} ${vehicle.model}`}
        onPress={() => router.push({ pathname: "/vehicle", params: { id: vehicle.id } })}
        className="mt-item min-h-[44px] items-center active:opacity-70"
      >
        <Lettering name={vehicle.model} width={width} />
        <Text variant="caption" className="px-margin text-center">
          {vehicle.make}, {vehicle.year}, {vehicle.fuelType.toLowerCase()} {vehicle.bodyType.toLowerCase()}
        </Text>
      </Pressable>

      <View style={{ height: 300 }}>
        <VehicleStage
          overhead
          bodyType={vehicle.bodyType}
          paint={vehicle.paintColor}
          areas={areas}
          label={`${vehicle.make} ${vehicle.model} in 3D, drag to turn`}
        />
      </View>

      <StatDial items={items} selected={reading} onSelect={setReading} />

      <View className="mt-item px-margin">
        <Panel className={reading === "papers" ? "py-inline" : "gap-stack"}>
          {reading === "health" ? (
            health.deductions.length === 0 ? (
              <Text>Serviced, papers valid, no open faults.</Text>
            ) : (
              health.deductions.map((d) => (
                <View key={d.label} className="flex-row items-start gap-stack">
                  <Text className="w-[36px] font-cond text-[17px] text-amber">-{d.points}</Text>
                  <Text className="flex-1 text-[15px]">{d.label}</Text>
                </View>
              ))
            )
          ) : reading === "service" ? (
            <>
              <Text>
                {toService <= 0
                  ? `Service overdue by ${km(-toService)}`
                  : `Next service in about ${km(toService)}`}
              </Text>
              <Text variant="caption">
                Last serviced {shortDay(vehicle.lastServiceDate)}, {km(sinceService)} ago
              </Text>
            </>
          ) : reading === "odometer" ? (
            <>
              <Text className="font-display text-[34px] leading-[40px]">{km(vehicle.odometerKm)}</Text>
              <Text variant="caption">Recorded drives add to this on their own.</Text>
              <Action label="Record a drive" tone="quiet" className="mt-stack" onPress={() => router.navigate("/drive")} />
            </>
          ) : reading === "papers" ? (
            <>
              <Paper name="Insurance" date={vehicle.insuranceExpiry} today={today} />
              {vehicle.fuelType !== "EV" && vehicle.pucExpiry ? (
                <Paper name="PUC certificate" date={vehicle.pucExpiry} today={today} divider />
              ) : null}
            </>
          ) : vehicle.openFaults.length === 0 ? (
            <>
              <Text>No open faults.</Text>
              <Action label="Check a symptom" tone="quiet" className="mt-stack" onPress={() => router.navigate("/diagnose")} />
            </>
          ) : (
            vehicle.openFaults.slice(0, 4).map((fault) => (
              <Pressable
                key={fault.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/diagnosis/[id]", params: { id: fault.id } })}
                className="min-h-[44px] flex-row items-center gap-item active:opacity-70"
              >
                <View
                  className={
                    fault.severity === "stop"
                      ? "h-[10px] w-[10px] rounded-full bg-destructive"
                      : fault.severity === "caution"
                        ? "h-[10px] w-[10px] rounded-full bg-amber"
                        : "h-[10px] w-[10px] rounded-full bg-signal"
                  }
                />
                <Text className="flex-1 text-[15px]" numberOfLines={2}>
                  {fault.summary}
                </Text>
              </Pressable>
            ))
          )}
        </Panel>
      </View>

      <View className="mt-group">{sos}</View>
    </View>
  );
}

function Paper({ name, date, today, divider }: { name: string; date: string; today: Date; divider?: boolean }) {
  const days = daysUntil(date, today);
  return (
    <View className={`min-h-[52px] flex-row items-center justify-between gap-item ${divider ? "border-t-hairline border-border" : ""}`}>
      <Text className="flex-1">{name}</Text>
      <Text
        className={`font-cond text-[17px] ${days < 0 ? "text-destructive" : days <= 30 ? "text-amber" : "text-muted-foreground"}`}
      >
        {days < 0 ? "Expired" : days <= 30 ? `${days} days left` : shortDay(date)}
      </Text>
    </View>
  );
}
