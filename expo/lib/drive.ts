// Turns a stream of GPS fixes into a drive: distance, live speed and top speed. Pure, so it is unit tested.

export type Fix = {
  latitude: number;
  longitude: number;
  /** Radius of uncertainty in metres, when the phone reports one. */
  accuracy: number | null;
  /** Metres per second, when the phone reports it. */
  speed: number | null;
  /** Milliseconds since 1970. */
  time: number;
};

export type Drive = {
  startedAt: number;
  distanceM: number;
  speedKmh: number;
  maxSpeedKmh: number;
  /** The last fix that counted towards the distance. */
  anchor: Fix | null;
};

/** Fixes vaguer than this are ignored. */
export const MAX_ACCURACY_M = 50;
/** Movement shorter than this is treated as the GPS wandering while parked. */
export const MIN_STEP_M = 8;
/** A jump faster than this between two fixes is a GPS glitch, not driving. */
export const MAX_SPEED_KMH = 220;
/** Shorter drives are not worth saving. */
export const MIN_DRIVE_M = 100;

export function metresBetween(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

export function startDrive(now: number): Drive {
  return { startedAt: now, distanceM: 0, speedKmh: 0, maxSpeedKmh: 0, anchor: null };
}

export function addFix(drive: Drive, fix: Fix): Drive {
  if (fix.accuracy != null && fix.accuracy > MAX_ACCURACY_M) return drive;
  if (!drive.anchor) return { ...drive, anchor: fix };
  const seconds = (fix.time - drive.anchor.time) / 1000;
  if (seconds <= 0) return drive;
  const step = metresBetween(drive.anchor, fix);
  const implied = (step / seconds) * 3.6;
  if (implied > MAX_SPEED_KMH) return drive;

  const reported = fix.speed != null && fix.speed >= 0 ? fix.speed * 3.6 : implied;
  const speedKmh = reported < 3 ? 0 : Math.min(reported, MAX_SPEED_KMH);
  if (step < MIN_STEP_M) return { ...drive, speedKmh };
  return {
    ...drive,
    distanceM: drive.distanceM + step,
    speedKmh,
    maxSpeedKmh: Math.max(drive.maxSpeedKmh, speedKmh),
    anchor: fix,
  };
}

/** "0:42", "12:05", "1:03:20". */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** "850 m", "3.4 km", "128 km". */
export function distanceLabel(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`;
  const km = metres / 1000;
  return km < 100 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}
