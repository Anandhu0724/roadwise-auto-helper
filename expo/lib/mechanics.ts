// Real garages near a point, from OpenStreetMap. No API key; one search per request keeps within its usage rules.
import { Platform } from "react-native";

import { distanceKm } from "./format";

export type Garage = {
  id: string;
  name: string;
  phone: string | null;
  address: string;
  latitude: number;
  longitude: number;
  km: number;
};

export const SEARCH_RADIUS_KM = 10;

type Place = {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  type: string;
  name?: string;
  display_name: string;
  extratags?: Record<string, string> | null;
};

const REPAIR_TYPES = ["car_repair", "motorcycle_repair", "motorcycle", "tyres"];

export async function findGarages(
  at: { latitude: number; longitude: number },
  motorcycle: boolean,
): Promise<Garage[]> {
  const dLat = SEARCH_RADIUS_KM / 111;
  const dLng = dLat / Math.max(0.2, Math.cos((at.latitude * Math.PI) / 180));
  const box = [at.longitude - dLng, at.latitude + dLat, at.longitude + dLng, at.latitude - dLat].join(",");
  const query = motorcycle ? "bike service" : "car repair";
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=40&bounded=1&extratags=1&q=${encodeURIComponent(query)}&viewbox=${box}`,
    // Browsers set their own User-Agent; the phone names the app, as OpenStreetMap asks.
    Platform.OS === "web" ? undefined : { headers: { "User-Agent": "AutomatA/1.0 (vehicle breakdown help)" } },
  );
  if (!response.ok) throw new Error(`Garage search failed: ${response.status}`);
  const places = (await response.json()) as Place[];

  return places
    .filter((p) => REPAIR_TYPES.includes(p.type))
    .map((p) => {
      const point = { latitude: Number(p.lat), longitude: Number(p.lon) };
      const tags = p.extratags ?? {};
      const parts = p.display_name.split(", ");
      return {
        id: `${p.osm_type}-${p.osm_id}`,
        name: p.name || "Unnamed garage",
        phone: tags["phone"] ?? tags["contact:phone"] ?? tags["contact:mobile"] ?? null,
        address: parts.slice(p.name ? 1 : 0, p.name ? 3 : 2).join(", "),
        ...point,
        km: distanceKm(at, point),
      };
    })
    .filter((g) => g.km <= SEARCH_RADIUS_KM)
    .sort((a, b) => a.km - b.km);
}
