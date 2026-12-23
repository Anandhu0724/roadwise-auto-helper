import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { useSession } from "@/lib/supabase-auth";
import { accent, accentTint, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const tabs = usePlatformTabsOptions();
  if (loading) return null;
  if (!session) return <Redirect href="/welcome" />;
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
