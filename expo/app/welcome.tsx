// What a visitor sees before signing in: a car they can turn, and help if they're already stranded.
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, Chip, ChromeRule } from "@/components/kit";
import { VehicleStage } from "@/components/stage/VehicleStage";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/supabase-auth";

const SAMPLES = [
  { body: "Sedan", paint: "#1f6bff" },
  { body: "Hatchback", paint: "#c1121f" },
  { body: "SUV", paint: "#a7adb5" },
  { body: "Motorcycle", paint: "#e8690b" },
] as const;

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const [sample, setSample] = useState<(typeof SAMPLES)[number]>(SAMPLES[0]);
  if (session) return <Redirect href="/" />;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={[readable, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20, flexGrow: 1 }]}
    >
      <View className="gap-stack px-margin">
        <Text className="font-display text-[56px] leading-[64px]">
          Automat<Text className="font-display text-[56px] leading-[64px] text-electric">A</Text>
        </Text>
        <ChromeRule width={96} />
        <Text className="text-[17px] text-muted-foreground">
          Vehicle health, breakdown help and washes at your door.
        </Text>
      </View>

      <View style={{ height: 300 }} className="mt-item">
        <VehicleStage bodyType={sample.body} paint={sample.paint} label={`A sample ${sample.body}, drag to turn`} />
      </View>
      <View className="flex-row flex-wrap justify-center gap-stack px-margin">
        {SAMPLES.map((s) => (
          <Chip key={s.body} label={s.body} selected={s.body === sample.body} onPress={() => setSample(s)} />
        ))}
      </View>

      <View className="mt-group flex-1 justify-end gap-item px-margin">
        <Action label="Create account" onPress={() => router.push({ pathname: "/sign-in", params: { mode: "up" } })} />
        <Action label="Sign in" tone="quiet" onPress={() => router.push("/sign-in")} />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/sos")}
          className="min-h-[44px] items-center justify-center active:opacity-70"
        >
          <Text className="font-semi text-amber">Broken down? Find a garage now</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
