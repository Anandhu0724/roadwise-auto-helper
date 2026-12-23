// What makes a recorded drive believable enough to add to a vehicle's odometer.

export const MIN_DRIVE_M = 100;
export const MAX_DRIVE_M = 2_000_000;
export const MAX_DRIVE_HOURS = 24;
export const MAX_AVERAGE_KMH = 200;

export type DriveFacts = { startedAt: string; endedAt: string; distanceM: number };

/** Returns why a drive can't be saved, or null when it can. */
export function driveProblem(drive: DriveFacts, now: Date): string | null {
  const start = Date.parse(drive.startedAt);
  const end = Date.parse(drive.endedAt);
  if (!(end > start)) return "A drive has to end after it starts.";
  if (end > now.getTime() + 5 * 60_000) return "A drive can't end in the future.";
  const hours = (end - start) / 3_600_000;
  if (hours > MAX_DRIVE_HOURS) return "A drive can't be longer than a day.";
  if (drive.distanceM < MIN_DRIVE_M) return "That drive was too short to save.";
  if (drive.distanceM > MAX_DRIVE_M) return "That distance is too long for one drive.";
  if (drive.distanceM / 1000 / hours > MAX_AVERAGE_KMH) return "That distance doesn't fit the time driven.";
  return null;
}
