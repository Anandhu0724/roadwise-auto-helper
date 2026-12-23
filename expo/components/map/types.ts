import type { MapData, MapPoint } from "@/lib/leaflet-html";

export type MapViewProps = MapData & {
  onPick?: (point: MapPoint) => void;
  onSelect?: (id: string) => void;
};
