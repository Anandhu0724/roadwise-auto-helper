import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { Action, LoadError, Skeleton } from "@/components/kit";
import { Screen } from "@/components/Screen";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, saveProfile } from "@/lib/api.gen";
import { SAMPLE_EMAIL, useSampleData } from "@/lib/sample-data";
import { loadProfile, profileResource, type Profile } from "@/lib/data";
import { signOut, useSession } from "@/lib/supabase-auth";

export default function AccountScreen() {
  const { session } = useSession();
  const sample = useSampleData();
  const toast = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);

  const load = () => {
    setFailed(false);
    loadProfile().then(setProfile, () => setFailed(true));
  };
  useEffect(load, []);

  const save = async () => {
    if (!profile) return;
    setBusy("save");
    try {
      const { setupDone: _done, ...details } = profile;
      const saved = await saveProfile(details);
      setProfile(saved);
      profileResource.update(() => saved);
      toast.show({ message: "Details saved" });
    } catch {
      toast.show({ message: "Couldn't save. Try again." });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await deleteAccount();
      await signOut();
      router.replace("/welcome");
      toast.show({ message: "Account deleted" });
    } catch {
      toast.show({ message: "Couldn't delete your account. Try again." });
      setBusy(null);
    }
  };

  return (
    <Screen>
      <View className="gap-item px-margin pt-inset">
        <Text variant="caption">{sample ? SAMPLE_EMAIL : session?.user.email}</Text>
        {failed ? (
          <LoadError what="your details" onRetry={load} />
        ) : !profile ? (
          <Skeleton height={320} />
        ) : (
          <>
            <Input
              accessibilityLabel="Your name"
              placeholder="Your name"
              value={profile.fullName}
              maxLength={80}
              textContentType="name"
              onChangeText={(fullName) => setProfile({ ...profile, fullName })}
            />
            <Input
              accessibilityLabel="Phone number"
              placeholder="Phone number, shared with garages on SOS"
              value={profile.phone}
              maxLength={24}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              onChangeText={(phone) => setProfile({ ...profile, phone })}
            />
            <Text variant="subtitle" className="mt-item">
              Emergency contact
            </Text>
            <Input
              accessibilityLabel="Contact's name"
              placeholder="Their name"
              value={profile.emergencyName}
              maxLength={80}
              onChangeText={(emergencyName) => setProfile({ ...profile, emergencyName })}
            />
            <Input
              accessibilityLabel="Contact's phone number"
              placeholder="Their phone number, for the SOS screen"
              value={profile.emergencyPhone}
              maxLength={24}
              keyboardType="phone-pad"
              onChangeText={(emergencyPhone) => setProfile({ ...profile, emergencyPhone })}
            />
            <Text variant="subtitle" className="mt-item">
              Home address
            </Text>
            <Input
              accessibilityLabel="Home address"
              placeholder="Used when you book a wash"
              value={profile.homeAddress}
              maxLength={300}
              multiline
              textContentType="fullStreetAddress"
              textAlignVertical="top"
              className="min-h-[72px]"
              onChangeText={(homeAddress) => setProfile({ ...profile, homeAddress })}
            />
            <Action label="Save details" busy={busy === "save"} onPress={save} />
          </>
        )}

        <View className="mt-group gap-item">
          <Action label="How your data is used" tone="quiet" onPress={() => router.push("/privacy")} />
          <Action
            label="Sign out"
            tone="quiet"
            onPress={async () => {
              await signOut();
              router.replace("/welcome");
            }}
          />
        </View>

        <View className="mt-pause gap-item">
          {confirming ? (
            <>
              <Text>This permanently deletes your vehicles, history, requests and bookings.</Text>
              <Action label="Delete everything" tone="danger" busy={busy === "delete"} onPress={remove} />
              <Action label="Keep my account" tone="quiet" onPress={() => setConfirming(false)} />
            </>
          ) : (
            <Action label="Delete account" tone="danger" onPress={() => setConfirming(true)} />
          )}
        </View>
      </View>
    </Screen>
  );
}
