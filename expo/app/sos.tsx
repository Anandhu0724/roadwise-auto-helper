// Breakdown SOS: pin where you are, pick a garage within 10 km, send them everything, follow progress.
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Linking, Platform, Pressable, ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, Panel, PlateRow, Skeleton, Timeline } from "@/components/kit";
import { MapView } from "@/components/map/MapView";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createBreakdown, updateBreakdown } from "@/lib/api.gen";
import { breakdownsResource, diagnosesResource, loadProfile, vehiclesResource, type Breakdown, type Vehicle } from "@/lib/data";
import { distanceKm } from "@/lib/format";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { findGarages, type Garage } from "@/lib/mechanics";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";
import { shareMessage } from "@/lib/sos-message";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { useLocation } from "@/lib/use-location";

const ACTIVE = ["sent", "accepted", "en_route"];
const STEPS = ["SOS Sent", "Mechanic Accepted", "En Route", "Resolved"];
const STEP_OF: Record<string, number> = { sent: 0, accepted: 1, en_route: 2, resolved: 3 };
const NEXT: Record<string, { status: "accepted" | "en_route" | "resolved"; label: string }> = {
  sent: { status: "accepted", label: "Garage accepted" },
  accepted: { status: "en_route", label: "Mechanic is on the way" },
  en_route: { status: "resolved", label: "Problem resolved" },
};

export default function SosScreen() {
  const { session, loading } = useSession();
  if (loading) return null;
  return session ? <SignedInSos /> : <SosView />;
}

function SignedInSos() {
  const { diagnosis: diagnosisId } = useLocalSearchParams<{ diagnosis?: string }>();
  const vehicles = vehiclesResource.useResource();
  const diagnoses = diagnosesResource.useResource();
  const breakdowns = breakdownsResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const diagnosis = diagnoses.data?.find((d) => d.id === diagnosisId);

  // A check sent from the diagnosis screen brings its own vehicle along.
  const wanted = diagnosis?.vehicleId;
  useEffect(() => {
    if (wanted) selectVehicle(wanted);
  }, [wanted]);

  // Name and phone from the account go with the details, so the garage can call back.
  const [driver, setDriver] = useState("");
  const [contact, setContact] = useState<{ name: string; phone: string } | null>(null);
  useEffect(() => {
    loadProfile().then(
      (p) => {
        setDriver([p.fullName, p.phone].filter(Boolean).join(", "));
        if (p.emergencyPhone) setContact({ name: p.emergencyName || "your emergency contact", phone: p.emergencyPhone });
      },
      () => {},
    );
  }, []);

  const active = breakdowns.data?.find((b) => ACTIVE.includes(b.status));
  const fault = diagnosis?.summary ?? vehicle?.openFaults[0]?.summary ?? "";

  return (
    <SosView
      signedIn
      driver={driver}
      contact={contact}
      vehicles={vehicles.data}
      vehicle={vehicle}
      suggestedFault={fault}
      request={active}
      requestLoading={breakdowns.data === undefined && !breakdowns.error}
    />
  );
}

function SosView({
  signedIn = false,
  driver = "",
  contact = null,
  vehicles,
  vehicle,
  suggestedFault = "",
  request,
  requestLoading = false,
}: {
  signedIn?: boolean;
  driver?: string;
  /** The driver's own emergency contact, from their account. */
  contact?: { name: string; phone: string } | null;
  vehicles?: Vehicle[] | undefined;
  vehicle?: Vehicle | undefined;
  suggestedFault?: string;
  request?: Breakdown | undefined;
  requestLoading?: boolean;
}) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const location = useLocation();
  const [garages, setGarages] = useState<Garage[] | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState(false);

  // While a request is open the map stays on where it was raised.
  const here = request ? { latitude: request.latitude, longitude: request.longitude } : location.point;
  const motorcycle = vehicle?.bodyType === "Motorcycle";
  const lat = here?.latitude;
  const lng = here?.longitude;

  const search = useCallback(() => {
    if (lat === undefined || lng === undefined) return () => {};
    let stale = false;
    setGarages(null);
    setSearchFailed(false);
    // A short pause so moving the pin several times makes one search.
    const timer = setTimeout(() => {
      findGarages({ latitude: lat, longitude: lng }, motorcycle).then(
        (list) => !stale && setGarages(list),
        () => !stale && setSearchFailed(true),
      );
    }, 800);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [lat, lng, motorcycle]);
  useEffect(() => search(), [search]);

  const chosen = request?.mechanic
    ? { ...request.mechanic, id: "chosen", address: "", km: distanceKm(request, request.mechanic) }
    : (garages?.find((g) => g.id === selected) ?? garages?.[0]);
  const listed = garages ?? [];

  const fault = request?.faultSummary || suggestedFault;
  const message = here
    ? shareMessage({
        point: here,
        vehicle: request?.vehicleLabel || (vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}), ${vehicle.fuelType}` : ""),
        fault,
        driver,
      })
    : "";

  const share = async () => {
    try {
      if (Platform.OS === "web" && !(globalThis.navigator as { share?: unknown }).share) {
        await (globalThis.navigator as unknown as { clipboard: { writeText: (t: string) => Promise<void> } }).clipboard.writeText(message);
        toast.show({ message: "Details copied. Paste them to the garage." });
        return;
      }
      await Share.share({ message });
    } catch {
      // Closing the share sheet isn't a failure.
    }
  };

  const open = (url: string) => Linking.openURL(url).catch(() => toast.show({ message: "Couldn't open that on this phone." }));

  const send = async () => {
    if (!location.point) return;
    setBusy(true);
    try {
      const created = await createBreakdown({
        vehicleId: vehicle?.id ?? null,
        latitude: location.point.latitude,
        longitude: location.point.longitude,
        faultSummary: fault.slice(0, 600),
        mechanic: chosen
          ? { name: chosen.name, phone: chosen.phone, latitude: chosen.latitude, longitude: chosen.longitude }
          : null,
      });
      breakdownsResource.update((list) => [created, ...list]);
      success();
      await share();
    } catch {
      toast.show({ message: "Couldn't save the SOS. Call a garage directly." });
    } finally {
      setBusy(false);
    }
  };

  const advance = async (status: "accepted" | "en_route" | "resolved" | "cancelled") => {
    if (!request || updating) return;
    // One change at a time, so two quick taps can't arrive out of order.
    setUpdating(true);
    breakdownsResource.update((list) => list.map((b) => (b.id === request.id ? { ...b, status } : b)));
    try {
      await updateBreakdown({ id: request.id, status });
      if (status === "resolved") {
        success();
        toast.show({ message: "Glad you're moving again" });
        router.back();
      }
    } catch {
      toast.show({ message: "Couldn't update. Try again." });
      void breakdownsResource.reload();
    } finally {
      setUpdating(false);
    }
  };

  const next = request ? NEXT[request.status] : undefined;

  return (
    <View className="flex-1 bg-background">
      <View style={{ height: 300 }}>
        <MapView
          center={here ?? { latitude: 20.59, longitude: 78.96 }}
          zoom={here ? 13 : 4}
          pin={here}
          radiusKm={10}
          markers={(request?.mechanic && chosen ? [chosen] : listed).map((g) => ({
            id: g.id,
            label: g.name,
            latitude: g.latitude,
            longitude: g.longitude,
          }))}
          selectedId={chosen?.id ?? null}
          onSelect={setSelected}
          {...(request ? {} : { onPick: location.choose })}
        />
      </View>

      <ScrollView
        contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        {requestLoading ? <Skeleton height={80} /> : null}

        {request ? (
          <Panel className="gap-item">
            <Timeline steps={STEPS} current={STEP_OF[request.status] ?? 0} />
            {next ? <Action label={next.label} busy={updating} onPress={() => void advance(next.status)} /> : null}
            <Text variant="caption" className="text-center text-[13px]">
              Update this as you hear from the garage.
            </Text>
          </Panel>
        ) : null}

        {!here ? (
          <Panel className="gap-item">
            {location.state === "denied" || location.state === "failed" ? (
              <>
                <Text variant="subtitle">
                  {location.state === "denied" ? "Location is off" : "Couldn't find you"}
                </Text>
                <Text variant="caption">Tap the map to drop a pin where you are.</Text>
                <Action label="Try my location again" tone="quiet" onPress={() => void location.request()} />
              </>
            ) : location.state === "ask" ? (
              <>
                <Text variant="subtitle">Where are you stuck?</Text>
                <Text variant="caption">
                  Your location pins the breakdown and finds garages within 10 km. Next, your phone asks for permission.
                </Text>
                <Action label="Continue" tone="amber" onPress={() => void location.request()} />
              </>
            ) : (
              <>
                <Text variant="subtitle">Finding you</Text>
                <Skeleton height={56} />
                <Text variant="caption">You can also tap the map to drop a pin.</Text>
              </>
            )}
          </Panel>
        ) : (
          <>
            <View className="flex-row items-center justify-between gap-item">
              <Text className="flex-1 font-cond text-[17px]">
                {here.latitude.toFixed(5)}, {here.longitude.toFixed(5)}
              </Text>
              {!request ? (
                <Text variant="caption" className="text-[13px]">
                  Tap the map to move the pin
                </Text>
              ) : null}
            </View>

            {!request && signedIn && vehicles && vehicles.length > 1 ? (
              <View className="-mx-margin">
                <PlateRow vehicles={vehicles} selectedId={vehicle?.id} onSelect={selectVehicle} />
              </View>
            ) : null}

            {fault ? (
              <Text variant="caption" className="text-[13px]">
                Fault to share: {fault}
              </Text>
            ) : null}

            {contact && here ? (
              <Panel className="gap-item">
                <View>
                  <Text variant="caption" className="text-[13px]">
                    Emergency contact
                  </Text>
                  <Text className="font-semi">Tell {contact.name}</Text>
                </View>
                <View className="flex-row gap-stack">
                  <Action
                    label="Call"
                    tone="quiet"
                    className="flex-1"
                    icon={<SymbolView name={{ ios: "phone.fill", android: "call", web: "call" }} size={18} tintColor={c.foreground} />}
                    onPress={() => void open(`tel:${contact.phone.replace(/[^\d+]/g, "")}`)}
                  />
                  <Action
                    label="Message"
                    tone="quiet"
                    className="flex-1"
                    onPress={() =>
                      void open(
                        `sms:${contact.phone.replace(/[^\d+]/g, "")}${Platform.OS === "ios" ? "&" : "?"}body=${encodeURIComponent(message)}`,
                      )
                    }
                  />
                </View>
              </Panel>
            ) : null}

            {chosen ? (
              <Panel className="gap-item">
                <View className="flex-row items-start justify-between gap-item">
                  <View className="flex-1">
                    <Text variant="caption" className="text-[13px]">
                      {request ? "Your garage" : chosen.id === garages?.[0]?.id ? "Nearest garage" : "Chosen garage"}
                    </Text>
                    <Text className="font-semi">{chosen.name}</Text>
                    {chosen.address ? (
                      <Text variant="caption" className="text-[13px]">
                        {chosen.address}
                      </Text>
                    ) : null}
                  </View>
                  <Text className="font-display text-[22px] text-ember">{chosen.km.toFixed(1)} km</Text>
                </View>
                <View className="flex-row gap-stack">
                  {chosen.phone ? (
                    <Action
                      label="Call"
                      tone="quiet"
                      className="flex-1"
                      icon={<SymbolView name={{ ios: "phone.fill", android: "call", web: "call" }} size={18} tintColor={c.foreground} />}
                      onPress={() => void open(`tel:${chosen.phone!.split(/[;,]/)[0]!.replace(/[^\d+]/g, "")}`)}
                    />
                  ) : null}
                  <Action
                    label="Directions"
                    tone="quiet"
                    className="flex-1"
                    onPress={() => void open(`https://www.google.com/maps/dir/?api=1&destination=${chosen.latitude},${chosen.longitude}`)}
                  />
                </View>
                {!chosen.phone ? (
                  <Text variant="caption" className="text-[13px]">
                    No phone number is listed for this garage.
                  </Text>
                ) : null}
              </Panel>
            ) : null}

            {signedIn && !request && !requestLoading ? (
              <Action
                label={chosen ? "Send SOS and share details" : "Save SOS and share details"}
                tone="amber"
                busy={busy}
                icon={<SymbolView {...symbolProps("square.and.arrow.up")} size={18} tintColor={c.background} />}
                onPress={() => void send()}
              />
            ) : (
              <Action label="Share my location" tone="amber" onPress={() => void share()} />
            )}
            {!request ? (
              <Text variant="caption" className="text-center text-[13px]">
                Garages don't get this automatically. Share it with them or call.
              </Text>
            ) : null}

            {request ? (
              <Action label="Cancel this request" tone="danger" disabled={updating} onPress={() => void advance("cancelled")} />
            ) : (
              <View className="gap-stack">
                <Text variant="subtitle">Garages within 10 km</Text>
                {searchFailed ? (
                  <Panel className="gap-item">
                    <Text variant="caption">Couldn't search for garages right now.</Text>
                    <Action label="Search again" tone="quiet" onPress={() => void search()} />
                  </Panel>
                ) : garages === null ? (
                  <Skeleton height={96} />
                ) : garages.length === 0 ? (
                  <Text variant="caption">
                    None are listed on the map nearby. You can still share your location with anyone who can help.
                  </Text>
                ) : (
                  garages.slice(0, 12).map((g) => (
                    <Pressable
                      key={g.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: g.id === chosen?.id }}
                      onPress={() => setSelected(g.id)}
                      className="min-h-[52px] flex-row items-center justify-between gap-item border-b-hairline border-border py-stack active:opacity-70"
                    >
                      <View className="flex-1">
                        <Text className={g.id === chosen?.id ? "font-semi text-[15px] text-ember" : "text-[15px]"}>
                          {g.name}
                        </Text>
                        <Text variant="caption" className="text-[13px]" numberOfLines={1}>
                          {g.phone ?? g.address}
                        </Text>
                      </View>
                      <Text className="font-cond text-[17px] text-muted-foreground">{g.km.toFixed(1)} km</Text>
                    </Pressable>
                  ))
                )}
              </View>
            )}
          </>
        )}

        {!signedIn ? (
          <Action label="Sign in to save and track requests" tone="quiet" onPress={() => router.push("/sign-in")} />
        ) : null}
      </ScrollView>
    </View>
  );
}
