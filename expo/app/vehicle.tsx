// Add or edit a vehicle.
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { ColorPicker } from "@/components/ColorPicker";
import { Action, Chip, Skeleton } from "@/components/kit";
import { DateField } from "@/components/native";
import { Screen } from "@/components/Screen";
import { VehicleStage } from "@/components/stage/VehicleStage";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createVehicle, deleteVehicle, updateVehicle } from "@/lib/api.gen";
import { vehiclesResource, type Vehicle } from "@/lib/data";
import { fromIsoDay, isoDay } from "@/lib/format";
import { success } from "@/lib/haptics";
import { selectVehicle } from "@/lib/selection";

const BODIES = ["Hatchback", "Sedan", "SUV", "Motorcycle"] as const;
const FUELS = ["Petrol", "Diesel", "EV", "Hybrid"] as const;
const GEARBOXES = ["Manual", "Automatic", "AMT", "CVT", "DCT"] as const;

const yearFromNow = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d;
};

export default function VehicleScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const vehicles = vehiclesResource.useResource();
  const existing = id ? vehicles.data?.find((v) => v.id === id) : undefined;
  return (
    <>
      <Stack.Screen options={{ title: id ? "Edit vehicle" : "Add vehicle" }} />
      {id && !existing ? (
        <Screen>
          <View className="px-margin pt-inset">
            <Skeleton height={300} />
          </View>
        </Screen>
      ) : (
        <Form key={existing?.id ?? "new"} existing={existing} />
      )}
    </>
  );
}

function Form({ existing }: { existing: Vehicle | undefined }) {
  const toast = useToast();
  const [make, setMake] = useState(existing?.make ?? "");
  const [model, setModel] = useState(existing?.model ?? "");
  const [year, setYear] = useState(existing ? String(existing.year) : "");
  const [bodyType, setBody] = useState<(typeof BODIES)[number]>((existing?.bodyType as (typeof BODIES)[number]) ?? "Hatchback");
  const [fuelType, setFuel] = useState<(typeof FUELS)[number]>((existing?.fuelType as (typeof FUELS)[number]) ?? "Petrol");
  const [transmission, setGearbox] = useState<(typeof GEARBOXES)[number]>(
    (existing?.transmission as (typeof GEARBOXES)[number]) ?? "Manual",
  );
  const [plate, setPlate] = useState(existing?.licensePlate ?? "");
  const [paint, setPaint] = useState(existing?.paintColor ?? "#c1121f");
  const [odometer, setOdometer] = useState(existing ? String(existing.odometerKm) : "");
  const [serviceOdometer, setServiceOdometer] = useState(existing ? String(existing.lastServiceOdometerKm) : "");
  const [insurance, setInsurance] = useState(existing ? fromIsoDay(existing.insuranceExpiry) : yearFromNow());
  const [puc, setPuc] = useState(existing?.pucExpiry ? fromIsoDay(existing.pucExpiry) : yearFromNow());
  const [serviced, setServiced] = useState(existing ? fromIsoDay(existing.lastServiceDate) : new Date());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => setError(null), [make, model, year, plate, odometer, serviceOdometer]);

  const number = (text: string) => Number(text.replace(/[^\d]/g, ""));

  const save = async () => {
    const y = number(year);
    if (!make.trim() || !model.trim()) return setError("Enter the make and model.");
    if (y < 1950 || y > new Date().getFullYear() + 1) return setError("Enter the year the vehicle was made.");
    if (!plate.trim()) return setError("Enter the number plate.");
    if (!odometer.trim()) return setError("Enter the odometer reading.");
    const reading = number(odometer);
    // Left blank, the last service is taken to be today's reading.
    const atService = serviceOdometer.trim() ? number(serviceOdometer) : reading;
    if (atService > reading) return setError("The reading at last service can't be higher than today's.");
    setBusy("save");
    const input = {
      make: make.trim(),
      model: model.trim(),
      year: y,
      bodyType,
      fuelType,
      transmission,
      licensePlate: plate.trim().toUpperCase(),
      paintColor: paint,
      odometerKm: reading,
      lastServiceOdometerKm: atService,
      insuranceExpiry: isoDay(insurance),
      pucExpiry: fuelType === "EV" ? null : isoDay(puc),
      lastServiceDate: isoDay(serviced),
    };
    try {
      const saved = existing ? await updateVehicle({ id: existing.id, ...input }) : await createVehicle(input);
      vehiclesResource.update((list) =>
        existing ? list.map((v) => (v.id === saved.id ? saved : v)) : [...list, saved],
      );
      selectVehicle(saved.id);
      success();
      router.back();
      toast.show({ message: existing ? "Vehicle updated" : `${saved.model} parked in your garage` });
      void vehiclesResource.reload();
    } catch {
      setError("Couldn't save the vehicle. Check your connection and try again.");
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!existing) return;
    setBusy("delete");
    try {
      await deleteVehicle({ id: existing.id });
      vehiclesResource.update((list) => list.filter((v) => v.id !== existing.id));
      router.back();
      toast.show({ message: "Vehicle removed" });
    } catch {
      setError("Couldn't remove the vehicle. Try again.");
      setBusy(null);
    }
  };

  return (
    <Screen>
      <View style={{ height: 220 }}>
        <VehicleStage bodyType={bodyType} paint={paint} label="Preview of your vehicle" />
      </View>
      <View className="gap-group px-margin">
        <View className="gap-item">
          <Field label="Body type">
            <Choices options={BODIES} value={bodyType} onChange={setBody} />
          </Field>
          <Field label="Paint colour">
            <ColorPicker value={paint} onChange={setPaint} />
          </Field>
        </View>

        <View className="gap-item">
          <Field label="Make">
            <Input accessibilityLabel="Make" placeholder="Maruti, Hyundai, Royal Enfield" value={make} onChangeText={setMake} maxLength={40} />
          </Field>
          <Field label="Model">
            <Input accessibilityLabel="Model" placeholder="Swift, Creta, Classic 350" value={model} onChangeText={setModel} maxLength={40} />
          </Field>
          <Field label="Year">
            <Input accessibilityLabel="Year" placeholder="2021" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
          </Field>
          <Field label="Number plate">
            <Input accessibilityLabel="Number plate" placeholder="KA01AB1234" value={plate} onChangeText={setPlate} autoCapitalize="characters" autoCorrect={false} maxLength={16} />
          </Field>
          <Field label="Fuel">
            <Choices options={FUELS} value={fuelType} onChange={setFuel} />
          </Field>
          <Field label="Transmission">
            <Choices options={GEARBOXES} value={transmission} onChange={setGearbox} />
          </Field>
        </View>

        <View className="gap-item">
          <Field label="Odometer now (km)">
            <Input accessibilityLabel="Odometer now in km" placeholder="24500" value={odometer} onChangeText={setOdometer} keyboardType="number-pad" />
          </Field>
          <Field label="Odometer at last service (km)">
            <Input accessibilityLabel="Odometer at last service in km" placeholder="Same as now if just serviced" value={serviceOdometer} onChangeText={setServiceOdometer} keyboardType="number-pad" />
          </Field>
          <DateField label="Last service date" value={serviced} onChange={setServiced} />
          <DateField label="Insurance expires" value={insurance} onChange={setInsurance} />
          {fuelType === "EV" ? null : <DateField label="PUC expires" value={puc} onChange={setPuc} />}
        </View>

        <View className="gap-item">
          {error ? (
            <Text accessibilityLiveRegion="polite" className="text-destructive">
              {error}
            </Text>
          ) : null}
          <Action label={existing ? "Save changes" : "Add to garage"} busy={busy === "save"} onPress={save} />
          {existing ? (
            confirming ? (
              <>
                <Text variant="caption">Removing it also deletes its diagnosis history.</Text>
                <Action label={`Remove ${existing.model}`} tone="danger" busy={busy === "delete"} onPress={remove} />
                <Action label="Keep it" tone="quiet" onPress={() => setConfirming(false)} />
              </>
            ) : (
              <Action label="Remove vehicle" tone="danger" onPress={() => setConfirming(true)} />
            )
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-stack">
      <Text className="font-medium text-[15px] text-muted-foreground">{label}</Text>
      {children}
    </View>
  );
}

function Choices<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-stack">
      {options.map((o) => (
        <Chip key={o} label={o} selected={o === value} onPress={() => onChange(o)} />
      ))}
    </View>
  );
}
