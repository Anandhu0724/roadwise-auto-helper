// The vehicle health score and what each hotspot reports. Pure, so it is unit tested.

export type Severity = "safe" | "caution" | "stop";
export type Level = "good" | "watch" | "bad";

export type HealthVehicle = {
  bodyType: string;
  fuelType: string;
  odometerKm: number;
  lastServiceOdometerKm: number;
  insuranceExpiry: string;
  pucExpiry: string | null;
  lastServiceDate: string;
  openFaults: { severity: string; summary: string }[];
};

export type Deduction = { label: string; points: number };

const DAY = 86_400_000;

/** Whole days from `today` to a YYYY-MM-DD date; negative once it has passed. */
export function daysUntil(date: string, today: Date): number {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const then = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((then - now) / DAY);
}

export function serviceInterval(bodyType: string): number {
  return bodyType === "Motorcycle" ? 5_000 : 10_000;
}

function distancePenalty(km: number, interval: number): number {
  const used = km / interval;
  if (used <= 0.5) return 0;
  if (used <= 1) return Math.round((used - 0.5) * 30);
  return Math.min(30, Math.round(15 + (used - 1) * 30));
}

function documentDeduction(name: string, expiry: string, today: Date): Deduction | null {
  const days = daysUntil(expiry, today);
  if (days < 0) return { label: `${name} has expired`, points: 20 };
  if (days <= 30) {
    return { label: days === 0 ? `${name} expires today` : `${name} expires in ${days} days`, points: 8 };
  }
  return null;
}

const FAULT_POINTS: Record<string, number> = { stop: 30, caution: 15, safe: 4 };

export function computeHealth(v: HealthVehicle, today: Date) {
  const deductions: Deduction[] = [];

  const km = Math.max(0, v.odometerKm - v.lastServiceOdometerKm);
  const distance = distancePenalty(km, serviceInterval(v.bodyType));
  if (distance > 0) {
    deductions.push({ label: `${km.toLocaleString("en-IN")} km since the last service`, points: distance });
  }
  if (-daysUntil(v.lastServiceDate, today) > 365) {
    deductions.push({ label: "No service for over a year", points: 10 });
  }

  const insurance = documentDeduction("Insurance", v.insuranceExpiry, today);
  if (insurance) deductions.push(insurance);
  // Electric vehicles need no emission certificate.
  if (v.fuelType !== "EV" && v.pucExpiry) {
    const puc = documentDeduction("PUC certificate", v.pucExpiry, today);
    if (puc) deductions.push(puc);
  }

  const faultPoints = Math.min(
    50,
    v.openFaults.reduce((sum, f) => sum + (FAULT_POINTS[f.severity] ?? 0), 0),
  );
  if (faultPoints > 0) {
    const n = v.openFaults.length;
    deductions.push({ label: n === 1 ? "1 open fault" : `${n} open faults`, points: faultPoints });
  }

  const score = Math.max(0, 100 - deductions.reduce((sum, d) => sum + d.points, 0));
  const level: Level = score >= 80 ? "good" : score >= 55 ? "watch" : "bad";
  return { score, level, deductions };
}

export type Area = "engine" | "wheels" | "battery";

export const AREA_NAMES: Record<Area, string> = {
  engine: "Engine and hood",
  wheels: "Tyres and wheels",
  battery: "Battery and body",
};

export function faultArea(summary: string): Area {
  if (/\b(brak\w*|tyres?|tires?|wheels?|suspension|alignment|puncture|steering)\b/i.test(summary)) return "wheels";
  if (/\b(batter\w*|electric\w*|alternator|lights?|headlamp|body|dent|paint|door|wiper|horn)\b/i.test(summary)) {
    return "battery";
  }
  return "engine";
}

export function areaStatus(v: HealthVehicle, area: Area, today: Date): { level: Level; lines: string[] } {
  const faults = v.openFaults.filter((f) => faultArea(f.summary) === area);
  const lines = faults.map((f) => f.summary);
  let level: Level = faults.some((f) => f.severity === "stop") ? "bad" : faults.length ? "watch" : "good";

  if (area === "engine") {
    const km = Math.max(0, v.odometerKm - v.lastServiceOdometerKm);
    const left = serviceInterval(v.bodyType) - km;
    if (left <= 0) {
      lines.push(`Service overdue by ${(-left).toLocaleString("en-IN")} km`);
      if (level === "good") level = "watch";
    } else if (!faults.length) {
      lines.push(`Next service in about ${left.toLocaleString("en-IN")} km`);
    }
  }
  if (!lines.length) lines.push("No faults reported");
  return { level, lines };
}
