// The map on phones. Browsers use MapView.web.tsx.
import { useEffect, useRef, useState } from "react";
import { TurboModuleRegistry, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { MAP_HTML, readMapMessage, type MapData } from "@/lib/leaflet-html";

import type { MapViewProps } from "./types";

// An installed build made before maps were added has no web view; say so instead of crashing.
const webview = TurboModuleRegistry.get("RNCWebViewModule")
  ? (require("react-native-webview") as typeof import("react-native-webview"))
  : null;

export function MapView({ onPick, onSelect, ...data }: MapViewProps) {
  const ref = useRef<InstanceType<NonNullable<typeof webview>["WebView"]>>(null);
  const [ready, setReady] = useState(false);
  const json = JSON.stringify(data satisfies MapData);

  useEffect(() => {
    if (ready) ref.current?.injectJavaScript(`window.render(${json});true;`);
  }, [ready, json]);

  if (!webview) {
    return (
      <View className="flex-1 items-center justify-center bg-card px-margin">
        <Text variant="caption" className="text-center">
          Update AutomatA to see the map.
        </Text>
      </View>
    );
  }
  const { WebView } = webview;
  return (
    <WebView
      ref={ref}
      // OpenStreetMap asks every map to say where it is shown from.
      source={{ html: MAP_HTML, baseUrl: process.env.EXPO_PUBLIC_LOVABLE_API_URL ?? "https://lovable.app" }}
      originWhitelist={["*"]}
      applicationNameForUserAgent="AutomatA/1.0"
      style={{ flex: 1, backgroundColor: "#0f1217" }}
      scrollEnabled={false}
      nestedScrollEnabled
      onMessage={(event) => {
        const message = readMapMessage(event.nativeEvent.data);
        if (message?.type === "ready") setReady(true);
        if (message?.type === "pick") onPick?.({ latitude: message.latitude, longitude: message.longitude });
        if (message?.type === "select") onSelect?.(message.id);
      }}
      // Links in the page (map credits) stay out of the map.
      onShouldStartLoadWithRequest={(request) => !request.url.includes("openstreetmap.org/copyright")}
    />
  );
}
