// Sample-data mode, for store screenshots: a link with `lovable-sample-data=1` shows the made-up records below in
// place of the signed-in driver's, and `lovable-sample-data=0` turns it off. It is held in memory only, so a restart
// turns it off too. Nothing is written: saving still goes to the real account, and the database is untouched.
import { useGlobalSearchParams } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";

import type {
  GetProfileOutput,
  ListBreakdownsOutput,
  ListDiagnosesOutput,
  ListDrivesOutput,
  ListVehiclesOutput,
  ListWashesOutput,
} from "./api.gen";

let on = false;
const listeners = new Set<() => void>();

export function sampleDataOn(): boolean {
  return on;
}

export function useSampleData(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    sampleDataOn,
    sampleDataOn,
  );
}

/** Reads the link's switch. Mounted once, in the root layout, so it is set before any screen asks for data. */
export function useSampleDataLink(onChange: () => void) {
  const params = useGlobalSearchParams();
  const raw = params["lovable-sample-data"];
  const wanted = raw === "1" ? true : raw === "0" ? false : on;
  const changed = wanted !== on;
  on = wanted;
  useEffect(() => {
    if (!changed) return;
    for (const notify of listeners) notify();
    onChange();
  }, [changed, onChange]);
}

/** Uses `sample` instead of the real request while the mode is on. */
export function sampled<T>(real: () => Promise<T>, sample: () => T): () => Promise<T> {
  return () => (on ? Promise.resolve(sample()) : real());
}

export const SAMPLE_EMAIL = "rohan.mehta@example.com";

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const at = (daysAgo: number, hour: number, minute = 0) => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const CAR = "5a1c0de0-0000-4000-8000-000000000001";
const SUV = "5a1c0de0-0000-4000-8000-000000000002";
const FAULT = "5a1c0de0-0000-4000-8000-000000000011";

export const sampleProfile = (): GetProfileOutput => ({
  fullName: "Rohan Mehta",
  phone: "+91 555 0142",
  emergencyName: "Priya Mehta",
  emergencyPhone: "+91 555 0177",
  homeAddress: "14 Lakeview Residency, Example Road, Kochi",
  setupDone: true,
});

export const sampleVehicles = (): ListVehiclesOutput["vehicles"] => [
  {
    id: CAR,
    make: "Maruti",
    model: "Swift",
    year: 2022,
    bodyType: "Hatchback",
    fuelType: "Petrol",
    transmission: "Manual",
    licensePlate: "KL 07 EX 5501",
    paintColor: "#c1121f",
    odometerKm: 28_460,
    lastServiceOdometerKm: 22_100,
    insuranceExpiry: day(212),
    pucExpiry: day(96),
    lastServiceDate: day(-148),
    openFaults: [{ id: FAULT, severity: "caution", summary: "Front brake pads are likely worn" }],
  },
  {
    id: SUV,
    make: "Hyundai",
    model: "Creta",
    year: 2023,
    bodyType: "SUV",
    fuelType: "Diesel",
    transmission: "Automatic",
    licensePlate: "KL 07 EX 5502",
    paintColor: "#d9dde3",
    odometerKm: 12_840,
    lastServiceOdometerKm: 10_050,
    insuranceExpiry: day(301),
    pucExpiry: day(180),
    lastServiceDate: day(-62),
    openFaults: [],
  },
];

export const sampleDiagnoses = (): ListDiagnosesOutput["diagnoses"] => [
  {
    id: FAULT,
    vehicleId: CAR,
    vehicleLabel: "Maruti Swift",
    symptoms: "High-pitched squeal from the front wheels when braking, louder at low speed.",
    obdCode: null,
    hasPhoto: true,
    severity: "caution",
    summary: "Front brake pads are likely worn",
    causes: [
      {
        cause: "Worn front brake pads",
        probability: 72,
        explanation:
          "The wear indicator touches the disc once the pad is thin, which makes this squeal.",
      },
      {
        cause: "Glazed pads or discs",
        probability: 18,
        explanation:
          "Hard braking can harden the pad surface, so it squeals even with material left.",
      },
      {
        cause: "Dust or a small stone at the caliper",
        probability: 10,
        explanation: "Trapped grit rubs on the disc and usually clears after cleaning.",
      },
    ],
    costMinInr: 1800,
    costMaxInr: 4200,
    diyChecks: [
      "Look through the wheel spokes: less than 3 mm of pad means replace",
      "Check the brake fluid level against the MIN mark",
      "Listen for whether the noise stops when you press the pedal harder",
    ],
    resolvedAt: null,
    createdAt: at(2, 18, 20),
  },
  {
    id: "5a1c0de0-0000-4000-8000-000000000012",
    vehicleId: SUV,
    vehicleLabel: "Hyundai Creta",
    symptoms: "AC takes long to cool in the afternoon.",
    obdCode: null,
    hasPhoto: false,
    severity: "safe",
    summary: "Cabin air filter is probably clogged",
    causes: [
      {
        cause: "Clogged cabin air filter",
        probability: 65,
        explanation: "A dusty filter cuts airflow, so the cabin cools slowly.",
      },
      {
        cause: "Low refrigerant",
        probability: 35,
        explanation: "A slow leak lowers cooling over months.",
      },
    ],
    costMinInr: 400,
    costMaxInr: 2500,
    diyChecks: ["Pull out the cabin filter behind the glovebox and check for dust"],
    resolvedAt: at(9, 11),
    createdAt: at(12, 9, 40),
  },
];

export const sampleBreakdowns = (): ListBreakdownsOutput["breakdowns"] => [];

export const sampleDrives = (): ListDrivesOutput["drives"] => [
  {
    id: "5a1c0de0-0000-4000-8000-000000000021",
    vehicleId: CAR,
    vehicleLabel: "Maruti Swift",
    startedAt: at(0, 8, 42),
    endedAt: at(0, 9, 16),
    distanceM: 18_400,
    maxSpeedKmh: 74,
  },
  {
    id: "5a1c0de0-0000-4000-8000-000000000022",
    vehicleId: CAR,
    vehicleLabel: "Maruti Swift",
    startedAt: at(1, 18, 5),
    endedAt: at(1, 18, 47),
    distanceM: 21_900,
    maxSpeedKmh: 81,
  },
  {
    id: "5a1c0de0-0000-4000-8000-000000000023",
    vehicleId: SUV,
    vehicleLabel: "Hyundai Creta",
    startedAt: at(3, 7, 30),
    endedAt: at(3, 9, 58),
    distanceM: 142_300,
    maxSpeedKmh: 96,
  },
];

const samplePackages: ListWashesOutput["packages"] = [
  {
    id: "foam",
    name: "Exterior Foam Wash",
    description: "Snow foam pre-soak, pressure rinse, hand wash, wheels, glass and drying.",
    priceInr: 399,
    durationMin: 30,
    durationMaxMin: 45,
  },
  {
    id: "interior",
    name: "Interior Deep Clean",
    description: "Deep vacuum, seat shampoo, carpet and roof liner, dashboard conditioning.",
    priceInr: 1499,
    durationMin: 120,
    durationMaxMin: 240,
  },
  {
    id: "detailing",
    name: "Full Detailing",
    description: "Interior deep clean plus clay bar, polish and wax protection.",
    priceInr: 3499,
    durationMin: 210,
    durationMaxMin: 360,
  },
];

export const sampleWashes = (): ListWashesOutput => ({
  packages: samplePackages,
  bookings: [
    {
      id: "5a1c0de0-0000-4000-8000-000000000031",
      vehicleLabel: "Maruti Swift",
      packageId: "foam",
      packageName: "Exterior Foam Wash",
      priceInr: 399,
      date: day(2),
      timeSlot: "10 AM to 12",
      address: "14 Lakeview Residency, Example Road, Kochi",
      latitude: 9.9816,
      longitude: 76.2999,
      status: "assigned",
      createdAt: at(0, 9, 30),
    },
  ],
});
