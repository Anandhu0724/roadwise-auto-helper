// The person's position, asked for only when a screen needs it.
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { TurboModuleRegistry, Platform } from "react-native";

import type { MapPoint } from "./leaflet-html";

export type LocationState = "checking" | "ask" | "finding" | "found" | "denied" | "failed";

export function useLocation() {
  const [state, setState] = useState<LocationState>("checking");
  const [point, setPoint] = useState<MapPoint | null>(null);

  const find = useCallback(async () => {
    setState("finding");
    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPoint({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setState("found");
    } catch {
      setState("failed");
    }
  }, []);

  /** Asks the system for permission (once), then finds the position. */
  const request = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return setState("denied");
      await find();
    } catch {
      setState("failed");
    }
  }, [find]);

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then(
      (permission) => {
        if (permission.granted) void find();
        else setState(permission.canAskAgain || Platform.OS === "web" ? "ask" : "denied");
      },
      () => setState("ask"),
    );
  }, [find]);

  /** A point chosen on the map by hand. */
  const choose = useCallback((next: MapPoint) => {
    setPoint(next);
    setState("found");
  }, []);

  return { state, point, request, choose };
}
