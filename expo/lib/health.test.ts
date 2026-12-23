import { describe, expect, test } from "bun:test";

import { areaStatus, computeHealth, type HealthVehicle } from "./health";

const today = new Date(2026, 11, 23);

const fresh: HealthVehicle = {
  bodyType: "Sedan",
  fuelType: "Petrol",
  odometerKm: 20_000,
  lastServiceOdometerKm: 20_000,
  insuranceExpiry: "2027-10-01",
  pucExpiry: "2027-06-01",
  lastServiceDate: "2026-11-01",
  openFaults: [],
};

const score = (changes: Partial<HealthVehicle>) => computeHealth({ ...fresh, ...changes }, today).score;

describe("vehicle health score", () => {
  test("a freshly serviced vehicle with valid papers and no faults scores 100", () => {
    expect(score({})).toBe(100);
  });

  test("distance since the last service lowers the score", () => {
    expect(score({ odometerKm: 30_000 })).toBe(85);
    expect(score({ odometerKm: 35_000 })).toBe(70);
  });

  test("documents close to expiry cost less than expired ones", () => {
    expect(score({ insuranceExpiry: "2027-01-10" })).toBe(92);
    expect(score({ insuranceExpiry: "2026-12-01" })).toBe(80);
    expect(score({ pucExpiry: "2026-12-01" })).toBe(80);
  });

  test("an electric vehicle is not marked down for a PUC date", () => {
    expect(score({ fuelType: "EV", pucExpiry: "2026-01-01" })).toBe(100);
  });

  test("reported faults lower the score by how serious they are", () => {
    expect(score({ openFaults: [{ severity: "caution", summary: "Brake pads worn" }] })).toBe(85);
    expect(score({ openFaults: [{ severity: "stop", summary: "Engine overheating" }] })).toBe(70);
  });

  test("a fault shows on the matching hotspot only", () => {
    const vehicle = { ...fresh, openFaults: [{ severity: "stop", summary: "Brake pads worn through" }] };
    expect(areaStatus(vehicle, "wheels", today).level).toBe("bad");
    expect(areaStatus(vehicle, "engine", today).level).toBe("good");
  });
});
