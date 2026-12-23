// Page scaffolds: a tab's own title block, and the padded scroll every pushed screen uses.
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ChromeRule } from "@/components/kit";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

export function Screen({
  children,
  tab = false,
  onRefresh,
}: {
  children: ReactNode;
  /** A tab's root: no native header above it. */
  tab?: boolean;
  onRefresh?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const c = useThemeColors();
  const top = tab && Platform.OS !== "ios" ? insets.top : 0;
  const bottom = tab ? (Platform.OS === "web" ? clearance : 24) : insets.bottom + 32;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: c.background }}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingTop: top + 8, paddingBottom: bottom }]}
        refreshControl={
          onRefresh ? <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={c.mutedForeground} /> : undefined
        }
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function TabTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View className="mb-item min-h-[52px] flex-row items-center justify-between px-margin">
      <View className="flex-1 gap-inline">
        <Text className="font-display text-[34px] leading-[40px]">{title}</Text>
        <ChromeRule />
      </View>
      {right}
    </View>
  );
}
