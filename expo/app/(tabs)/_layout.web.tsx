import { Redirect } from "expo-router";
import { useEffect } from "react";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { profileResource } from "@/lib/data";
import { useSampleData } from "@/lib/sample-data";
import { useSession } from "@/lib/supabase-auth";
import { accent, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const sample = useSampleData();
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
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.md }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
