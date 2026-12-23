import { Redirect } from "expo-router";
import { useEffect } from "react";
import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { profileResource } from "@/lib/data";
import { useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";
import { accent, accentTint, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const sample = useSampleData();
  const tabs = usePlatformTabsOptions();
  const profile = profileResource.useResource();
  // A profile request made before the session was restored is thrown away, so ask again once it is known.
  const userId = session?.user.id;
  const reloadProfile = profile.reload;
  useEffect(() => {
    if (userId) void reloadProfile();
  }, [userId, reloadProfile]);
  if (loading) return null;
  // Sample data needs no account: store screenshots are taken signed out.
  if (!session && !sample) return <Redirect href="/welcome" />;
  // A new driver sets up their details first. If the profile can't be read, the app opens as usual.
  if (profile.data === undefined && !profile.error) return null;
  if (profile.data?.setupDone === false) return <Redirect href="/setup" />;
  return (
    <NativeTabs {...tabs} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
