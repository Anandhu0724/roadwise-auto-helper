// Doorstep carwash: the three packages, and where each booking has got to.
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { Action, LoadError, Panel, Skeleton, Timeline } from "@/components/kit";
import { Screen, TabTitle } from "@/components/Screen";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { cancelWash } from "@/lib/api.gen";
import { washesResource, type WashBooking } from "@/lib/data";
import { inr, shortDay, washDuration } from "@/lib/format";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const STEPS = ["Requested", "Assigned", "On the Way", "Completed"];
const STEP_OF: Record<string, number> = { requested: 0, assigned: 1, on_the_way: 2, completed: 3 };

export default function WashScreen() {
  const c = useThemeColors();
  const washes = washesResource.useResource();
  const bookings = washes.data?.bookings ?? [];

  return (
    <Screen tab onRefresh={() => void washes.reload()}>
      <TabTitle title="Doorstep Wash" />
      <View className="gap-group px-margin">
        {!washes.data ? (
          washes.error ? (
            <LoadError what="wash packages" onRetry={washes.reload} />
          ) : (
            <Skeleton height={260} />
          )
        ) : (
          <>
            <View className="gap-stack">
              {washes.data.packages.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Book ${p.name}, ${inr(p.priceInr)}`}
                  onPress={() => router.push({ pathname: "/wash-book", params: { package: p.id } })}
                  className="active:opacity-70"
                >
                  <Panel className="flex-row items-center gap-item">
                    <View className="flex-1 gap-inline">
                      <Text className="font-semi text-[17px]">{p.name}</Text>
                      <Text variant="caption" className="text-[13px]">
                        {p.description}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="font-display text-[22px] leading-[28px] text-electric">{inr(p.priceInr)}</Text>
                      <Text variant="caption" className="text-[13px]">
                        {washDuration(p.durationMin, p.durationMaxMin)}
                      </Text>
                    </View>
                    <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.mutedForeground} />
                  </Panel>
                </Pressable>
              ))}
            </View>

            {bookings.length > 0 ? (
              <View className="gap-stack">
                <Text variant="subtitle">Your bookings</Text>
                {bookings.map((b) => (
                  <Booking key={b.id} booking={b} />
                ))}
              </View>
            ) : (
              <Text variant="caption" className="text-center">
                Pick a package and your booking's progress shows here.
              </Text>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

function Booking({ booking }: { booking: WashBooking }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const step = STEP_OF[booking.status];
  const cancellable = booking.status === "requested" || booking.status === "assigned";

  const cancel = async () => {
    setBusy(true);
    try {
      const updated = await cancelWash({ id: booking.id });
      washesResource.update((data) => ({
        ...data,
        bookings: data.bookings.map((b) => (b.id === updated.id ? updated : b)),
      }));
      toast.show({ message: "Booking cancelled" });
    } catch {
      toast.show({ message: "Couldn't cancel. Try again." });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <Panel className="gap-item">
      <View className="flex-row items-start justify-between gap-item">
        <View className="flex-1">
          <Text className="font-semi">{booking.packageName}</Text>
          <Text variant="caption">
            {shortDay(booking.date)}, {booking.timeSlot}
          </Text>
        </View>
        <Text className="font-display text-[20px]">{inr(booking.priceInr)}</Text>
      </View>
      <Text variant="caption" className="text-[13px]">
        {booking.vehicleLabel}
        {"\n"}
        {booking.address}
      </Text>
      {step === undefined ? (
        <Text className="text-muted-foreground">{booking.status === "cancelled" ? "Cancelled" : "Status updated"}</Text>
      ) : (
        <Timeline steps={STEPS} current={step} />
      )}
      {cancellable ? (
        confirming ? (
          <View className="flex-row gap-stack">
            <Action label="Cancel booking" tone="danger" busy={busy} className="flex-1" onPress={() => void cancel()} />
            <Action label="Keep it" tone="quiet" className="flex-1" onPress={() => setConfirming(false)} />
          </View>
        ) : (
          <Action label="Cancel" tone="quiet" onPress={() => setConfirming(true)} />
        )
      ) : null}
    </Panel>
  );
}
