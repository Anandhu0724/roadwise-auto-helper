// The garage: the chosen vehicle floating in 3D, its health and papers, and SOS within reach.
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { HealthGauge } from "@/components/HealthGauge";
import { Action, LoadError, Panel, PlateRow, Skeleton } from "@/components/kit";
import { Screen, TabTitle } from "@/components/Screen";
import { VehicleStage } from "@/components/stage/VehicleStage";
import { Text } from "@/components/ui/Text";
import { breakdownsResource, vehiclesResource, type Vehicle } from "@/lib/data";
import { km, shortDay } from "@/lib/format";
import { areaStatus, computeHealth, daysUntil } from "@/lib/health";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const ACTIVE = ["sent", "accepted", "en_route"];
const SOS_WORDS: Record<string, string> = {
  sent: "SOS Sent",
  accepted: "Mechanic Accepted",
  en_route: "Mechanic En Route",
};

export default function GarageScreen() {
  const c = useThemeColors();
  const vehicles = vehiclesResource.useResource();
  const breakdowns = breakdownsResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const active = breakdowns.data?.find((b) => ACTIVE.includes(b.status));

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
    <View className="gap-stack px-margin">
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
          <View style={{ height: 300 }}>
            <VehicleStage bodyType="Sedan" paint="#1f6bff" label="A sample sedan" />
          </View>
          <View className="gap-stack px-margin">
            <Text className="font-display text-[28px] leading-[34px]">Park your first vehicle</Text>
            <Text variant="caption">Add it once to track its health, diagnose faults and book washes.</Text>
            <Action label="Add vehicle" onPress={() => router.push("/vehicle")} className="mt-stack" />
          </View>
          <View className="mt-group">{sos}</View>
        </View>
      ) : (
        <Garage vehicle={vehicle} vehicles={vehicles.data} sos={sos} />
      )}
    </Screen>
  );
}

function Garage({ vehicle, vehicles, sos }: { vehicle: Vehicle; vehicles: Vehicle[]; sos: React.ReactNode }) {
  const today = new Date();
  const health = computeHealth(vehicle, today);
  const areas = {
    engine: areaStatus(vehicle, "engine", today),
    wheels: areaStatus(vehicle, "wheels", today),
    battery: areaStatus(vehicle, "battery", today),
  };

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
        className="mt-item min-h-[44px] flex-row items-center justify-between gap-item px-margin active:opacity-70"
      >
        <View className="flex-1">
          <Text className="font-semi text-[22px] leading-[28px]">
            {vehicle.make} {vehicle.model}
          </Text>
          <Text variant="caption">
            {vehicle.year}, {vehicle.fuelType} {vehicle.bodyType.toLowerCase()}, {km(vehicle.odometerKm)}
          </Text>
        </View>
        <Text className="font-semi text-[15px] text-electric">Edit</Text>
      </Pressable>

      <View style={{ height: 300 }}>
        <VehicleStage
          bodyType={vehicle.bodyType}
          paint={vehicle.paintColor}
          areas={areas}
          label={`${vehicle.make} ${vehicle.model} in 3D, drag to turn`}
        />
      </View>

      <View className="mt-stack">{sos}</View>

      <View className="mt-group flex-row items-center gap-inset px-margin">
        <HealthGauge score={health.score} level={health.level} />
        <View className="flex-1 gap-stack">
          {health.deductions.length === 0 ? (
            <Text>Serviced, papers valid, no open faults.</Text>
          ) : (
            health.deductions.map((d) => (
              <View key={d.label} className="flex-row items-start gap-stack">
                <Text className="w-[32px] font-cond text-[17px] text-amber">-{d.points}</Text>
                <Text className="flex-1 text-[15px]">{d.label}</Text>
              </View>
            ))
          )}
        </View>
      </View>

      {vehicle.openFaults.length > 0 ? (
        <View className="mt-group gap-stack px-margin">
          <Text variant="subtitle">Open faults</Text>
          {vehicle.openFaults.slice(0, 3).map((fault) => (
            <Pressable
              key={fault.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/diagnosis/[id]", params: { id: fault.id } })}
              className="active:opacity-70"
            >
              <Panel className="flex-row items-center gap-item">
                <View
                  className={
                    fault.severity === "stop"
                      ? "h-[10px] w-[10px] rounded-full bg-destructive"
                      : fault.severity === "caution"
                        ? "h-[10px] w-[10px] rounded-full bg-amber"
                        : "h-[10px] w-[10px] rounded-full bg-electric"
                  }
                />
                <Text className="flex-1 text-[15px]" numberOfLines={2}>
                  {fault.summary}
                </Text>
              </Panel>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="mt-group px-margin">
        <Text variant="subtitle" className="mb-item">
          Papers and service
        </Text>
        <Panel className="py-inline">
          <Paper name="Insurance" date={vehicle.insuranceExpiry} today={today} />
          {vehicle.fuelType !== "EV" && vehicle.pucExpiry ? (
            <Paper name="PUC certificate" date={vehicle.pucExpiry} today={today} divider />
          ) : null}
          <View className="min-h-[52px] flex-row items-center justify-between border-t-hairline border-border">
            <Text className="flex-1">Last service</Text>
            <Text variant="caption">{shortDay(vehicle.lastServiceDate)}</Text>
          </View>
        </Panel>
      </View>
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
