// Book a wash: vehicle, package, day and time, and a pinned address, then a summary to confirm.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Action, Chip, LoadError, Panel, PlateRow, Skeleton } from "@/components/kit";
import { MapView } from "@/components/map/MapView";
import { Screen } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, bookWash } from "@/lib/api.gen";
import { profileResource, vehiclesResource, washesResource } from "@/lib/data";
import { inr, isoDay, shortDay } from "@/lib/format";
import { success } from "@/lib/haptics";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";
import { TIME_SLOTS, openSlots } from "@/lib/slots";
import { useLocation } from "@/lib/use-location";

const DAYS = 10;

export default function WashBookScreen() {
  const params = useLocalSearchParams<{ package?: string }>();
  const toast = useToast();
  const vehicles = vehiclesResource.useResource();
  const washes = washesResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const location = useLocation();

  const [packageId, setPackage] = useState(params.package ?? "foam");
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  // Starts from the home address on the account; whatever is typed here wins.
  const home = profileResource.useResource().data?.homeAddress;
  useEffect(() => {
    if (home) setAddress((current) => current || home);
  }, [home]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const days = Array.from({ length: DAYS }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i))
    .filter((d) => openSlots(isoDay(d), now).length > 0);
  const date = day ?? isoDay(days[0]!);
  const slots = openSlots(date, now);
  const time = slot && slots.includes(slot) ? slot : null;
  const pack = washes.data?.packages.find((p) => p.id === packageId);

  if (!washes.data || !vehicles.data) {
    return (
      <Screen>
        <View className="px-margin pt-inset">
          {washes.error || vehicles.error ? (
            <LoadError
              what="the booking form"
              onRetry={() => {
                void washes.reload();
                void vehicles.reload();
              }}
            />
          ) : (
            <Skeleton height={360} />
          )}
        </View>
      </Screen>
    );
  }

  if (!vehicle) {
    return (
      <Screen>
        <View className="gap-item px-margin pt-inset">
          <Text>Add the vehicle you want washed first.</Text>
          <Action label="Add vehicle" onPress={() => router.push("/vehicle")} />
        </View>
      </Screen>
    );
  }

  const book = async () => {
    if (!time) return setError("Pick a time slot.");
    if (!location.point) return setError("Pin your address on the map.");
    if (address.trim().length < 5) return setError("Write the address the team should come to.");
    setError(null);
    setBusy(true);
    try {
      const booking = await bookWash({
        vehicleId: vehicle.id,
        packageId,
        date,
        timeSlot: time,
        address: address.trim(),
        latitude: location.point.latitude,
        longitude: location.point.longitude,
      });
      washesResource.update((data) => ({ ...data, bookings: [booking, ...data.bookings] }));
      success();
      router.back();
      toast.show({ message: "Wash requested" });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? e.message : "Couldn't book. Your choices are kept, so try again.");
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View className="gap-group pt-inset">
        <View className="gap-stack">
          <Label>Vehicle</Label>
          <PlateRow vehicles={vehicles.data} selectedId={vehicle.id} onSelect={selectVehicle} />
        </View>

        <View className="gap-stack px-margin">
          <Label inset>Package</Label>
          <View className="flex-row flex-wrap gap-stack">
            {washes.data.packages.map((p) => (
              <Chip key={p.id} label={p.name} selected={p.id === packageId} onPress={() => setPackage(p.id)} />
            ))}
          </View>
        </View>

        <View className="gap-stack px-margin">
          <Label inset>Date</Label>
          <View className="flex-row flex-wrap gap-stack">
            {days.map((d) => {
              const value = isoDay(d);
              const label = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
              return <Chip key={value} label={label} selected={value === date} onPress={() => setDay(value)} />;
            })}
          </View>
        </View>

        <View className="gap-stack px-margin">
          <Label inset>Time</Label>
          <View className="flex-row flex-wrap gap-stack">
            {TIME_SLOTS.filter((s) => slots.includes(s.label)).map((s) => (
              <Chip key={s.label} label={s.label} selected={s.label === time} onPress={() => setSlot(s.label)} />
            ))}
          </View>
        </View>

        <View className="gap-stack px-margin">
          <Label inset>Where should we come?</Label>
          <View className="overflow-hidden rounded-card" style={{ height: 240 }}>
            <MapView
              center={location.point ?? { latitude: 20.59, longitude: 78.96 }}
              zoom={location.point ? 16 : 4}
              pin={location.point}
              markers={[]}
              selectedId={null}
              radiusKm={null}
              onPick={location.choose}
            />
          </View>
          {location.point ? (
            <Text variant="caption" className="text-[13px]">
              Pin set. Tap the map to move it.
            </Text>
          ) : location.state === "finding" || location.state === "checking" ? (
            <Text variant="caption" className="text-[13px]">
              Finding you. You can also tap the map.
            </Text>
          ) : (
            <>
              <Text variant="caption" className="text-[13px]">
                {location.state === "denied"
                  ? "Location is off. Tap the map to drop your pin."
                  : "Tap the map to drop your pin, or use your location."}
              </Text>
              <Action label="Use my location" tone="quiet" onPress={() => void location.request()} />
            </>
          )}
          <Input
            accessibilityLabel="Address"
            placeholder="Flat or house, street, landmark"
            value={address}
            onChangeText={setAddress}
            maxLength={300}
            multiline
            textContentType="fullStreetAddress"
            textAlignVertical="top"
            className="min-h-[72px]"
          />
        </View>

        <View className="gap-item px-margin">
          <Panel className="gap-inline">
            <Text variant="subtitle">Booking summary</Text>
            <Text variant="caption">
              {pack?.name ?? "Wash"} for {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
            </Text>
            <Text variant="caption">
              {shortDay(date)}
              {time ? `, ${time}` : ", time not picked"}
            </Text>
            {address.trim() ? <Text variant="caption">{address.trim()}</Text> : null}
            <Text className="mt-stack font-display text-[34px] leading-[42px]">{inr(pack?.priceInr ?? 0)}</Text>
          </Panel>
          {error ? (
            <Text accessibilityLiveRegion="polite" className="text-destructive">
              {error}
            </Text>
          ) : null}
          <Action label="Request wash" busy={busy} onPress={() => void book()} />
        </View>
      </View>
    </Screen>
  );
}

function Label({ children, inset = false }: { children: string; inset?: boolean }) {
  return <Text className={`font-medium text-[15px] text-muted-foreground ${inset ? "" : "px-margin"}`}>{children}</Text>;
}
