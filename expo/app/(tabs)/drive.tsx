// Live drive: speed, distance and time from the phone's GPS. Each saved drive adds to the vehicle's odometer.
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { Action, LoadError, Panel, PlateRow, Skeleton } from "@/components/kit";
import { Screen, TabTitle } from "@/components/Screen";
import { SpeedDial } from "@/components/SpeedDial";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, saveDrive } from "@/lib/api.gen";
import { drivesResource, vehiclesResource } from "@/lib/data";
import { clock, distanceLabel, MIN_DRIVE_M } from "@/lib/drive";
import { beginDrive, clearUnsaved, endDrive, useDriveSession, type DriveSession } from "@/lib/drive-session";
import { success } from "@/lib/haptics";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";

export default function DriveScreen() {
  const toast = useToast();
  const vehicles = vehiclesResource.useResource();
  const drives = drivesResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const { active, unsaved } = useDriveSession();
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const savingRef = useRef(false);

  // The clock keeps moving between GPS fixes.
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);

  const save = useCallback(
    async (session: DriveSession) => {
      if (savingRef.current) return;
      if (session.drive.distanceM < MIN_DRIVE_M) {
        clearUnsaved();
        toast.show({ message: "That drive was too short to save" });
        return;
      }
      savingRef.current = true;
      setSaving(true);
      setNotice(null);
      try {
        const saved = await saveDrive({
          vehicleId: session.vehicleId,
          startedAt: new Date(session.drive.startedAt).toISOString(),
          endedAt: new Date(session.endedAt ?? Date.now()).toISOString(),
          distanceM: Math.round(session.drive.distanceM),
          maxSpeedKmh: Math.round(session.drive.maxSpeedKmh),
        });
        clearUnsaved();
        drivesResource.update((list) => [saved.drive, ...list]);
        vehiclesResource.update((list) =>
          list.map((v) => (v.id === session.vehicleId ? { ...v, odometerKm: saved.odometerKm } : v)),
        );
        success();
        toast.show({ message: `${distanceLabel(saved.drive.distanceM)} added to the odometer` });
      } catch (e) {
        // Already saved by an earlier try whose answer never arrived: nothing more to add.
        if (e instanceof ApiError && e.status === 409) {
          clearUnsaved();
          void drivesResource.reload();
          void vehiclesResource.reload();
          toast.show({ message: "That drive was already saved" });
          return;
        }
        // A drive the server refuses, or whose vehicle is gone, can only be discarded.
        setNotice(
          e instanceof ApiError && (e.status === 400 || e.status === 403 || e.status === 404)
            ? e.status === 400
              ? e.message
              : "This drive's vehicle is no longer in your garage."
            : "Couldn't save the drive. It's kept on this phone, so try again.",
        );
      } finally {
        savingRef.current = false;
        setSaving(false);
      }
    },
    [toast],
  );

  const start = async () => {
    if (!vehicle) return;
    setStarting(true);
    setNotice(null);
    const result = await beginDrive(vehicle.id);
    setStarting(false);
    if (result === "denied") setNotice("Location is off for AutomatA. Turn it on in your phone's settings to record drives.");
    if (result === "failed") setNotice("Couldn't start. Check that location is switched on and try again.");
  };

  const stop = () => {
    const finished = endDrive();
    if (finished) void save(finished);
  };

  if (vehicles.data === undefined) {
    return (
      <Screen tab>
        <TabTitle title="Drive" />
        <View className="px-margin">
          {vehicles.error ? <LoadError what="your vehicles" onRetry={vehicles.reload} /> : <Skeleton height={320} />}
        </View>
      </Screen>
    );
  }

  const recording = active ? vehicles.data.find((v) => v.id === active.vehicleId) : undefined;

  return (
    <Screen tab onRefresh={active ? undefined : () => void drives.reload()}>
      <TabTitle title="Drive" />
      {active ? (
        <View className="gap-group">
          <Text variant="caption" className="px-margin">
            Recording {recording ? `${recording.make} ${recording.model}` : "your drive"}
          </Text>
          <SpeedDial speedKmh={active.drive.speedKmh} live />
          <View className="flex-row px-margin">
            <Figure label="Distance" value={distanceLabel(active.drive.distanceM)} />
            <Figure label="Time" value={clock(now - active.drive.startedAt)} />
            <Figure label="Top speed" value={`${Math.round(active.drive.maxSpeedKmh)} km/h`} />
          </View>
          <View className="gap-stack px-margin">
            <Action label="End drive" onPress={stop} />
            <Text variant="caption" className="text-center text-[13px]">
              Keep AutomatA open on screen until you arrive.
            </Text>
          </View>
        </View>
      ) : !vehicle ? (
        <View className="gap-item px-margin">
          <Text>Add the vehicle you drive, then record your trips here.</Text>
          <Action label="Add vehicle" onPress={() => router.push("/vehicle")} />
        </View>
      ) : (
        <View className="gap-group">
          <PlateRow vehicles={vehicles.data} selectedId={vehicle.id} onSelect={selectVehicle} />
          <SpeedDial speedKmh={0} live={false} />
          <View className="gap-stack px-margin">
            {unsaved ? (
              <Panel className="gap-item">
                <View>
                  <Text variant="subtitle">Unsaved drive</Text>
                  <Text variant="caption">
                    {distanceLabel(unsaved.drive.distanceM)} in{" "}
                    {clock((unsaved.endedAt ?? unsaved.drive.startedAt) - unsaved.drive.startedAt)}
                  </Text>
                </View>
                <Action label="Save drive" busy={saving} onPress={() => void save(unsaved)} />
                <Action label="Discard" tone="quiet" disabled={saving} onPress={clearUnsaved} />
              </Panel>
            ) : (
              <Action label="Start drive" busy={starting} onPress={() => void start()} />
            )}
            {notice ? (
              <Text accessibilityLiveRegion="polite" className="text-[15px] text-amber">
                {notice}
              </Text>
            ) : unsaved ? null : (
              <Text variant="caption" className="text-center text-[13px]">
                Uses your location while the drive is on screen. Each drive adds to {vehicle.model}'s odometer.
              </Text>
            )}
          </View>

          <View className="gap-item px-margin">
            <Text variant="subtitle">Recent drives</Text>
            {drives.data === undefined ? (
              drives.error ? (
                <LoadError what="your drives" onRetry={drives.reload} />
              ) : (
                <Skeleton height={120} />
              )
            ) : drives.data.length === 0 ? (
              <Text variant="caption">Your drives will be listed here after the first one.</Text>
            ) : (
              <Panel className="py-inline">
                {drives.data.slice(0, 8).map((d, i) => (
                  <View
                    key={d.id}
                    className={`min-h-[56px] flex-row items-center gap-item ${i > 0 ? "border-t-hairline border-border" : ""}`}
                  >
                    <View className="flex-1">
                      <Text className="text-[15px]" numberOfLines={1}>
                        {new Date(d.startedAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                        {", "}
                        {new Date(d.startedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                      </Text>
                      <Text variant="caption" className="text-[13px]" numberOfLines={1}>
                        {d.vehicleLabel}
                      </Text>
                    </View>
                    <Text className="font-display text-[22px] leading-[28px] text-ember">{distanceLabel(d.distanceM)}</Text>
                  </View>
                ))}
              </Panel>
            )}
          </View>
        </View>
      )}
    </Screen>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center">
      <Text className="font-display text-[28px] leading-[34px]" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text variant="caption" className="text-[13px]">
        {label}
      </Text>
    </View>
  );
}
