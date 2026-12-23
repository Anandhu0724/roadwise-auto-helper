// Describe what's wrong; get back how urgent it is, likely causes, cost and checks.
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Action, Chip, LoadError, Panel, PlateRow, SeverityBadge, Skeleton } from "@/components/kit";
import { Screen, TabTitle } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, runDiagnosis } from "@/lib/api.gen";
import { diagnosesResource, vehiclesResource } from "@/lib/data";
import { shortDay } from "@/lib/format";
import { success } from "@/lib/haptics";
import { selectVehicle, useSelectedVehicle } from "@/lib/selection";

const SYMPTOMS = ["Squeaking noise while braking", "Engine overheating", "Won't start", "Warning light on", "Vibration at speed"];

type Photo = { uri: string; dataUrl: string };

/** Shrinks a picture so it travels quickly and stays within the request limit. */
async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > 1024) context.resize({ width: 1024 });
  const image = await context.renderAsync();
  const out = await image.saveAsync({ compress: 0.6, format: SaveFormat.JPEG, base64: true });
  return { uri: out.uri, dataUrl: `data:image/jpeg;base64,${out.base64 ?? ""}` };
}

export default function DiagnoseScreen() {
  const vehicles = vehiclesResource.useResource();
  const history = diagnosesResource.useResource();
  const vehicle = useSelectedVehicle(vehicles.data);
  const [symptoms, setSymptoms] = useState("");
  const [code, setCode] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (camera: boolean) => {
    setError(null);
    try {
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return setError("Camera access is off. Choose a photo instead, or allow it in Settings.");
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.8 };
      const result = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled && result.assets[0]) setPhoto(await prepare(result.assets[0]));
    } catch {
      setError("Couldn't add that photo. Try another.");
    }
  };

  const run = async () => {
    if (!vehicle) return;
    const obd = code.trim().toUpperCase();
    if (symptoms.trim().length < 3) return setError("Describe what you're noticing.");
    if (obd && !/^[PBCU][0-9A-F]{4}$/.test(obd)) return setError("An OBD-II code looks like P0300.");
    setError(null);
    setBusy(true);
    try {
      const result = await runDiagnosis({
        vehicleId: vehicle.id,
        symptoms: symptoms.trim(),
        ...(obd ? { obdCode: obd } : {}),
        ...(photo ? { photo: photo.dataUrl } : {}),
      });
      diagnosesResource.update((list) => [result, ...list]);
      setSymptoms("");
      setCode("");
      setPhoto(null);
      success();
      router.push({ pathname: "/diagnosis/[id]", params: { id: result.id } });
    } catch (e) {
      // The server's own messages are written for drivers.
      setError(
        e instanceof ApiError && [402, 429, 502, 404].includes(e.status)
          ? e.message
          : "The check didn't go through. What you typed is still here, so try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen tab onRefresh={() => void history.reload()}>
      <TabTitle title="Diagnose" />
      {vehicles.data === undefined ? (
        <View className="px-margin">
          {vehicles.error ? <LoadError what="your vehicles" onRetry={vehicles.reload} /> : <Skeleton height={240} />}
        </View>
      ) : !vehicle ? (
        <View className="gap-item px-margin">
          <Text>Add a vehicle first, so the check knows what it's looking at.</Text>
          <Action label="Add vehicle" onPress={() => router.push("/vehicle")} />
        </View>
      ) : (
        <View className="gap-item">
          <PlateRow vehicles={vehicles.data} selectedId={vehicle.id} onSelect={selectVehicle} />
          <View className="gap-item px-margin">
            <Input
              accessibilityLabel="Symptoms"
              placeholder={`What is your ${vehicle.model} doing?`}
              value={symptoms}
              onChangeText={setSymptoms}
              multiline
              maxLength={1000}
              textAlignVertical="top"
              className="min-h-[112px]"
            />
            <View className="flex-row flex-wrap gap-stack">
              {SYMPTOMS.map((s) => (
                <Chip key={s} label={s} selected={symptoms === s} onPress={() => setSymptoms(s)} />
              ))}
            </View>
            <Input
              accessibilityLabel="OBD-II error code, optional"
              placeholder="OBD-II code, if you have one (P0300)"
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={5}
            />
            {photo ? (
              <View className="flex-row items-center gap-item">
                <Image source={{ uri: photo.uri }} style={{ width: 72, height: 72, borderRadius: 12 }} contentFit="cover" />
                <Text variant="caption" className="flex-1">
                  Photo attached
                </Text>
                <Chip label="Remove" selected={false} onPress={() => setPhoto(null)} />
              </View>
            ) : (
              <View className="flex-row gap-stack">
                <Action label="Take photo" tone="quiet" className="flex-1" onPress={() => void pick(true)} />
                <Action label="Choose photo" tone="quiet" className="flex-1" onPress={() => void pick(false)} />
              </View>
            )}
            {error ? (
              <Text accessibilityLiveRegion="polite" className="text-destructive">
                {error}
              </Text>
            ) : null}
            <Action label={busy ? "Checking your symptoms" : "Diagnose"} busy={busy} onPress={() => void run()} />
          </View>
        </View>
      )}

      {history.data && history.data.length > 0 ? (
        <View className="mt-group gap-stack px-margin">
          <Text variant="subtitle">Past checks</Text>
          {history.data.map((d) => (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/diagnosis/[id]", params: { id: d.id } })}
              className="active:opacity-70"
            >
              <Panel className="gap-stack">
                <View className="flex-row items-center justify-between gap-item">
                  <SeverityBadge severity={d.severity} />
                  <Text variant="caption" className="text-[13px]">
                    {d.resolvedAt ? "Fixed" : shortDay(d.createdAt.slice(0, 10))}
                  </Text>
                </View>
                <Text numberOfLines={2} className="text-[15px]">
                  {d.symptoms}
                </Text>
                <Text variant="caption" className="text-[13px]">
                  {d.vehicleLabel}
                </Text>
              </Panel>
            </Pressable>
          ))}
        </View>
      ) : history.error && !history.data ? (
        <View className="mt-group px-margin">
          <LoadError what="past checks" onRetry={history.reload} />
        </View>
      ) : null}
    </Screen>
  );
}
