export function inr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function km(value: number): string {
  return `${Math.round(value).toLocaleString("en-IN")} km`;
}

const two = (n: number) => String(n).padStart(2, "0");

/** A local calendar day as YYYY-MM-DD. */
export function isoDay(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function fromIsoDay(day: string): Date {
  const [y = 2000, m = 1, d = 1] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function shortDay(day: string): string {
  return fromIsoDay(day).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Great-circle distance in kilometres. */
export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

export function mapsLink(p: { latitude: number; longitude: number }): string {
  return `https://maps.google.com/?q=${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`;
}

/** "30–45 min", "2–4 hr", "3.5–6 hr"; a single value when there is no upper bound. */
export function washDuration(minMinutes: number, maxMinutes?: number | null): string {
  const hi = maxMinutes != null && maxMinutes > minMinutes ? maxMinutes : null;
  const inHours = (hi ?? minMinutes) >= 120;
  const show = (m: number) => (inHours ? String(Math.round((m / 60) * 10) / 10) : String(m));
  const unit = inHours ? "hr" : "min";
  return hi == null ? `${show(minMinutes)} ${unit}` : `${show(minMinutes)}–${show(hi)} ${unit}`;
}
