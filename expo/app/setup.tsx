// First-run setup: who you are, who to call, where you live, what you drive. Every step can be skipped
// and everything here can be changed later from Account.
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { Action, LoadError, Panel, Skeleton } from "@/components/kit";
import { Screen } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { saveProfile } from "@/lib/api.gen";
import { profileResource, vehiclesResource, type Profile } from "@/lib/data";
import { km, shortDay } from "@/lib/format";
import { success } from "@/lib/haptics";

const STEPS = ["You", "Emergency contact", "Home address", "Your vehicle"] as const;

export default function SetupScreen() {
  const profile = profileResource.useResource();
  return (
    <>
      <Stack.Screen options={{ title: "Set up AutomatA", headerBackVisible: false, gestureEnabled: false }} />
      {profile.data === undefined ? (
        <Screen>
          <View className="px-margin pt-inset">
            {profile.error ? <LoadError what="your details" onRetry={profile.reload} /> : <Skeleton height={280} />}
          </View>
        </Screen>
      ) : (
        <Steps initial={profile.data} />
      )}
    </>
  );
}

function Steps({ initial }: { initial: Profile }) {
  const vehicles = vehiclesResource.useResource();
  const [form, setForm] = useState(initial);
  // Start at the first thing still missing, so coming back never repeats a finished step.
  const [step, setStep] = useState(() =>
    !initial.fullName || !initial.phone ? 0 : !initial.emergencyPhone ? 1 : !initial.homeAddress ? 2 : 3,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setError(null), [form, step]);

  const set = (change: Partial<Profile>) => setForm((f) => ({ ...f, ...change }));
  const vehicle = vehicles.data?.[0];

  const save = async (done: boolean) => {
    setBusy(true);
    try {
      const saved = await saveProfile({
        fullName: form.fullName,
        phone: form.phone,
        emergencyName: form.emergencyName,
        emergencyPhone: form.emergencyPhone,
        homeAddress: form.homeAddress,
        ...(done && { setupDone: true as const }),
      });
      profileResource.update(() => saved);
      if (done) {
        success();
        router.replace("/");
      } else {
        setStep((s) => s + 1);
      }
    } catch {
      setError("Couldn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (step === 0 && !form.fullName.trim()) return setError("Enter your name.");
    if (step === 0 && form.phone.replace(/\D/g, "").length < 7) return setError("Enter your phone number.");
    if (step === 1 && form.emergencyName.trim() && form.emergencyPhone.replace(/\D/g, "").length < 7) {
      return setError("Enter their phone number too.");
    }
    void save(step === 3);
  };

  return (
    <Screen>
      <View className="gap-group px-margin pt-inset">
        <View className="gap-item">
          <View accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`} className="flex-row gap-stack">
            {STEPS.map((name, i) => (
              <View key={name} className={`h-[4px] flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />
            ))}
          </View>
          <View className="flex-row items-baseline gap-item">
            <Text className="font-display text-[34px] leading-[40px] text-ember">{String(step + 1).padStart(2, "0")}</Text>
            <Text accessibilityRole="header" className="flex-1 font-display text-[34px] leading-[40px]">
              {STEPS[step]}
            </Text>
          </View>
        </View>

        {step === 0 ? (
          <View className="gap-item">
            <Text variant="caption">Garages see these when you send them an SOS.</Text>
            <Input
              accessibilityLabel="Your name"
              placeholder="Your name"
              value={form.fullName}
              maxLength={80}
              textContentType="name"
              autoComplete="name"
              onChangeText={(fullName) => set({ fullName })}
            />
            <Input
              accessibilityLabel="Phone number"
              placeholder="Phone number"
              value={form.phone}
              maxLength={24}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              onChangeText={(phone) => set({ phone })}
            />
          </View>
        ) : step === 1 ? (
          <View className="gap-item">
            <Text variant="caption">Someone you can call or message from the SOS screen with one tap.</Text>
            <Input
              accessibilityLabel="Contact's name"
              placeholder="Their name"
              value={form.emergencyName}
              maxLength={80}
              onChangeText={(emergencyName) => set({ emergencyName })}
            />
            <Input
              accessibilityLabel="Contact's phone number"
              placeholder="Their phone number"
              value={form.emergencyPhone}
              maxLength={24}
              keyboardType="phone-pad"
              onChangeText={(emergencyPhone) => set({ emergencyPhone })}
            />
          </View>
        ) : step === 2 ? (
          <View className="gap-item">
            <Text variant="caption">Filled in for you when you book a wash at your door.</Text>
            <Input
              accessibilityLabel="Home address"
              placeholder="Flat or house, street, landmark, city"
              value={form.homeAddress}
              maxLength={300}
              multiline
              textContentType="fullStreetAddress"
              textAlignVertical="top"
              className="min-h-[96px]"
              onChangeText={(homeAddress) => set({ homeAddress })}
            />
          </View>
        ) : (
          <View className="gap-item">
            {vehicle ? (
              <Panel className="gap-inline">
                <Text variant="subtitle">
                  {vehicle.make} {vehicle.model}
                </Text>
                <Text variant="caption">
                  {vehicle.licensePlate}, {km(vehicle.odometerKm)}
                </Text>
                <Text variant="caption">Insurance to {shortDay(vehicle.insuranceExpiry)}</Text>
              </Panel>
            ) : (
              <Text variant="caption">
                Model, number plate, paint, odometer, insurance, PUC and last service. It takes about a minute.
              </Text>
            )}
            <Action
              label={vehicle ? "Edit vehicle details" : "Add vehicle details"}
              tone={vehicle ? "quiet" : "primary"}
              onPress={() => router.push(vehicle ? { pathname: "/vehicle", params: { id: vehicle.id } } : "/vehicle")}
            />
          </View>
        )}

        <View className="gap-item">
          {error ? (
            <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">
              {error}
            </Text>
          ) : null}
          {step < 3 || vehicle ? (
            <Action label={step === 3 ? "Open my garage" : "Continue"} busy={busy} onPress={next} />
          ) : null}
          <View className="flex-row justify-between">
            {step > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setStep(step - 1)}
                className="min-h-[44px] min-w-[44px] justify-center active:opacity-70"
              >
                <Text className="text-[15px] text-muted-foreground">Back</Text>
              </Pressable>
            ) : (
              <View />
            )}
            {step > 0 && !(step === 3 && vehicle) ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => (step === 3 ? void save(true) : setStep(step + 1))}
                className="min-h-[44px] min-w-[44px] justify-center active:opacity-70"
              >
                <Text className="text-[15px] text-ember">{step === 3 ? "Finish without a vehicle" : "Skip for now"}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Screen>
  );
}
