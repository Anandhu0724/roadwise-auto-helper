import { describe, expect, test } from "bun:test";

import { addFix, clock, distanceLabel, startDrive, type Fix } from "./drive";

// One degree of latitude is about 111.2 km, so 0.001° is about 111 m.
const fix = (lat: number, seconds: number, extra: Partial<Fix> = {}): Fix => ({
  latitude: lat,
  longitude: 76.9,
  accuracy: 8,
  speed: null,
  time: seconds * 1000,
  ...extra,
});

describe("a drive from GPS fixes", () => {
  test("adds up the distance and keeps the top speed", () => {
    let drive = startDrive(0);
    drive = addFix(drive, fix(8.5, 0));
    drive = addFix(drive, fix(8.501, 10)); // 111 m in 10 s, about 40 km/h
    drive = addFix(drive, fix(8.5015, 20)); // 56 m in 10 s, about 20 km/h
    expect(Math.round(drive.distanceM)).toBe(167);
    expect(Math.round(drive.maxSpeedKmh)).toBe(40);
    expect(Math.round(drive.speedKmh)).toBe(20);
  });

  test("ignores the GPS wandering while parked", () => {
    let drive = startDrive(0);
    drive = addFix(drive, fix(8.5, 0));
    for (let s = 1; s <= 30; s++) drive = addFix(drive, fix(8.5 + (s % 2) * 0.00003, s)); // 3 m back and forth
    expect(drive.distanceM).toBe(0);
    expect(drive.speedKmh).toBe(0);
  });

  test("ignores vague fixes and impossible jumps", () => {
    let drive = startDrive(0);
    drive = addFix(drive, fix(8.5, 0));
    drive = addFix(drive, fix(8.6, 5, { accuracy: 300 })); // too vague
    drive = addFix(drive, fix(8.6, 10)); // 11 km in 10 s
    expect(drive.distanceM).toBe(0);
  });

  test("uses the phone's own speed when it reports one", () => {
    let drive = startDrive(0);
    drive = addFix(drive, fix(8.5, 0));
    drive = addFix(drive, fix(8.501, 10, { speed: 15 })); // 15 m/s is 54 km/h
    expect(drive.speedKmh).toBe(54);
  });
});

test("labels", () => {
  expect(clock(42_000)).toBe("0:42");
  expect(clock(3_800_000)).toBe("1:03:20");
  expect(distanceLabel(854)).toBe("850 m");
  expect(distanceLabel(3_420)).toBe("3.4 km");
});
