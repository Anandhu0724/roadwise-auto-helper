// The text a driver sends a garage: where, what vehicle, what's wrong.
import { mapsLink } from "./format";

export function shareMessage(args: {
  point: { latitude: number; longitude: number };
  vehicle: string;
  fault: string;
  driver?: string;
}): string {
  return [
    "Vehicle breakdown: I need help.",
    args.driver ? `Driver: ${args.driver}` : "",
    args.vehicle ? `Vehicle: ${args.vehicle}` : "",
    args.fault ? `Problem (AI-assisted summary): ${args.fault}` : "",
    `Location: ${args.point.latitude.toFixed(6)}, ${args.point.longitude.toFixed(6)}`,
    mapsLink(args.point),
    "Sent from AutomatA",
  ]
    .filter(Boolean)
    .join("\n");
}
