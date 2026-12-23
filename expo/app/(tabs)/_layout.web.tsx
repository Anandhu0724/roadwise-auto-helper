import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { profileResource } from "@/lib/data";
import { useSession } from "@/lib/supabase-auth";
import { accent, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const profile = profileResource.useResource();
  if (loading) return null;
  if (!session) return <Redirect href="/welcome" />;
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
