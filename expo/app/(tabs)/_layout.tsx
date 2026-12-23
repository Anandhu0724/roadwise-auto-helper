import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { profileResource } from "@/lib/data";
import { useSession } from "@/lib/supabase-auth";
import { accent, accentTint, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const tabs = usePlatformTabsOptions();
  const profile = profileResource.useResource();
  if (loading) return null;
  if (!session) return <Redirect href="/welcome" />;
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
