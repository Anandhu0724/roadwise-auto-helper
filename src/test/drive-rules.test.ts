import { describe, expect, it } from "vitest";

import { driveProblem } from "../lib/drive-rules";

const now = new Date("2026-12-23T12:00:00Z");
const drive = (minutes: number, distanceM: number) => ({
  startedAt: "2026-12-23T10:00:00.000Z",
  endedAt: new Date(Date.parse("2026-12-23T10:00:00Z") + minutes * 60_000).toISOString(),
  distanceM,
});

describe("which drives are saved", () => {
  it("accepts an ordinary drive", () => {
    expect(driveProblem(drive(30, 18_000), now)).toBeNull();
  });
  it("refuses a drive under 100 metres", () => {
    expect(driveProblem(drive(5, 99), now)).toMatch(/too short/);
  });
  it("refuses a distance the time can't explain", () => {
    expect(driveProblem(drive(30, 150_000), now)).toMatch(/doesn't fit/);
  });
  it("refuses a drive that ends before it starts or in the future", () => {
    expect(driveProblem(drive(-10, 5_000), now)).toMatch(/after it starts/);
    expect(driveProblem(drive(600, 50_000), now)).toMatch(/future/);
  });
});
