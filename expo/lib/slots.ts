// Wash time slots. Today only offers slots that haven't started yet.
import { isoDay } from "./format";

export const TIME_SLOTS = [
  { label: "8 to 10 AM", start: 8 },
  { label: "10 AM to 12", start: 10 },
  { label: "12 to 2 PM", start: 12 },
  { label: "2 to 4 PM", start: 14 },
  { label: "4 to 6 PM", start: 16 },
] as const;

export function openSlots(day: string, now: Date): string[] {
  const today = isoDay(now);
  if (day < today) return [];
  return TIME_SLOTS.filter((s) => day > today || s.start > now.getHours()).map((s) => s.label);
}
