// One diagnosis, laid out as cards: urgency, causes, cost, and what to check yourself.
import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Action, LoadError, Panel, SeverityBadge, Skeleton } from "@/components/kit";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setDiagnosisResolved } from "@/lib/api.gen";
import { diagnosesResource, vehiclesResource } from "@/lib/data";
import { inr } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

export default function DiagnosisScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const toast = useToast();
  const history = diagnosesResource.useResource();
  const [done, setDone] = useState<number[]>([]);
  const d = history.data?.find((x) => x.id === id);

  if (!d) {
    return (
      <Screen>
        <View className="px-margin pt-inset">
          {history.error ? (
            <LoadError what="this diagnosis" onRetry={history.reload} />
          ) : history.data && !history.loading ? (
            <Text>This diagnosis is no longer available.</Text>
          ) : (
            <Skeleton height={320} />
          )}
        </View>
      </Screen>
    );
  }

  const resolve = async (resolved: boolean) => {
    diagnosesResource.update((list) =>
      list.map((x) => (x.id === d.id ? { ...x, resolvedAt: resolved ? new Date().toISOString() : null } : x)),
    );
    try {
      await setDiagnosisResolved({ id: d.id, resolved });
      void vehiclesResource.reload();
    } catch {
      toast.show({ message: "Couldn't update. Try again." });
      void history.reload();
    }
  };

  return (
    <Screen>
      <View className="gap-item px-margin pt-inset">
        <SeverityBadge severity={d.severity} large />
        <Text className="font-semi text-[22px] leading-[28px]">{d.summary}</Text>
        <Text variant="caption">
          {d.vehicleLabel}
          {d.obdCode ? `, code ${d.obdCode}` : ""}
        </Text>

        {d.causes.length > 0 ? (
          <Panel className="mt-item gap-item">
            <Text variant="subtitle">Likely causes</Text>
            {d.causes.map((cause, i) => (
              <View key={i} className="gap-inline">
                <View className="flex-row items-baseline justify-between gap-item">
                  <Text className="flex-1 font-medium">{cause.cause}</Text>
                  <Text className="font-display text-[20px] text-electric">{Math.round(cause.probability)}%</Text>
                </View>
                <View className="h-[6px] overflow-hidden rounded-full bg-muted">
                  <View
                    className="h-[6px] rounded-full bg-primary"
                    style={{ width: `${Math.max(3, Math.min(100, cause.probability))}%` }}
                  />
                </View>
                <Text variant="caption" className="text-[13px]">
                  {cause.explanation}
                </Text>
              </View>
            ))}
          </Panel>
        ) : null}

        {d.costMaxInr > 0 ? (
          <Panel>
            <Text variant="subtitle">Estimated repair cost</Text>
            <Text className="mt-inline font-display text-[34px] leading-[42px]">
              {inr(d.costMinInr)} to {inr(d.costMaxInr)}
            </Text>
            <Text variant="caption" className="text-[13px]">
              An estimate. Ask the garage for a quote before any work.
            </Text>
          </Panel>
        ) : null}

        {d.diyChecks.length > 0 ? (
          <Panel className="gap-inline">
            <Text variant="subtitle">Check before calling a mechanic</Text>
            {d.diyChecks.map((check, i) => {
              const ticked = done.includes(i);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: ticked }}
                  onPress={() => {
                    tick();
                    setDone((list) => (ticked ? list.filter((x) => x !== i) : [...list, i]));
                  }}
                  className="min-h-[44px] flex-row items-center gap-item py-inline active:opacity-70"
                >
                  <SymbolView
                    name={
                      ticked
                        ? { ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }
                        : { ios: "circle", android: "radio_button_unchecked", web: "radio_button_unchecked" }
                    }
                    size={22}
                    tintColor={ticked ? c.electric : c.mutedForeground}
                  />
                  <Text className={`flex-1 text-[15px] ${ticked ? "text-muted-foreground line-through" : ""}`}>{check}</Text>
                </Pressable>
              );
            })}
          </Panel>
        ) : null}

        <View className="mt-item gap-stack">
          {!d.resolvedAt ? (
            <>
              <Action
                label="Send this with SOS"
                tone="amber"
                icon={<SymbolView {...symbolProps("exclamationmark.triangle")} size={18} tintColor={c.background} />}
                onPress={() => router.push({ pathname: "/sos", params: { diagnosis: d.id } })}
              />
              <Action label="Mark as fixed" tone="quiet" onPress={() => void resolve(true)} />
            </>
          ) : d.causes.length > 0 ? (
            <>
              <Text className="text-center text-electric">Marked as fixed. It no longer lowers the health score.</Text>
              <Action label="Reopen" tone="quiet" onPress={() => void resolve(false)} />
            </>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
