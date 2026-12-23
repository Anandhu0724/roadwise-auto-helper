import { z } from "zod/v4";

export const BODY_TYPES = ["Hatchback", "Sedan", "SUV", "Motorcycle"] as const;
export const FUEL_TYPES = ["Petrol", "Diesel", "EV", "Hybrid"] as const;
export const TRANSMISSIONS = ["Manual", "Automatic", "AMT", "CVT", "DCT"] as const;
export const SEVERITIES = ["safe", "caution", "stop"] as const;
export const BREAKDOWN_STATUSES = ["sent", "accepted", "en_route", "resolved", "cancelled"] as const;
export const WASH_STATUSES = ["requested", "assigned", "on_the_way", "completed", "cancelled"] as const;

const day = z.iso.date();
const timestamp = z.iso.datetime({ offset: true });

export const VehicleInput = z.object({
  make: z.string().trim().min(1).max(40),
  model: z.string().trim().min(1).max(40),
  year: z.number().int().min(1950).max(2100),
  bodyType: z.enum(BODY_TYPES),
  fuelType: z.enum(FUEL_TYPES),
  transmission: z.enum(TRANSMISSIONS),
  licensePlate: z.string().trim().min(1).max(16),
  paintColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  odometerKm: z.number().int().min(0).max(5_000_000),
  lastServiceOdometerKm: z.number().int().min(0).max(5_000_000),
  insuranceExpiry: day,
  pucExpiry: day.nullable(),
  lastServiceDate: day,
});

export const Fault = z.object({
  id: z.uuid(),
  severity: z.enum(SEVERITIES),
  summary: z.string(),
});

export const Vehicle = VehicleInput.extend({
  id: z.uuid(),
  openFaults: z.array(Fault),
});

export const Cause = z.object({
  cause: z.string(),
  probability: z.number(),
  explanation: z.string(),
});

export const Diagnosis = z.object({
  id: z.uuid(),
  vehicleId: z.uuid(),
  vehicleLabel: z.string(),
  symptoms: z.string(),
  obdCode: z.string().nullable(),
  hasPhoto: z.boolean(),
  severity: z.enum(SEVERITIES),
  summary: z.string(),
  causes: z.array(Cause),
  costMinInr: z.number(),
  costMaxInr: z.number(),
  diyChecks: z.array(z.string()),
  resolvedAt: timestamp.nullable(),
  createdAt: timestamp,
});

export const Mechanic = z.object({
  name: z.string().max(200),
  phone: z.string().max(40).nullable(),
  latitude: z.number(),
  longitude: z.number(),
});

export const Breakdown = z.object({
  id: z.uuid(),
  vehicleId: z.uuid().nullable(),
  vehicleLabel: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  faultSummary: z.string(),
  mechanic: Mechanic.nullable(),
  status: z.enum(BREAKDOWN_STATUSES),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const WashPackage = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  priceInr: z.number(),
  durationMin: z.number(),
  durationMaxMin: z.number().nullable(),
});

export const WashBooking = z.object({
  id: z.uuid(),
  vehicleLabel: z.string(),
  packageId: z.string(),
  packageName: z.string(),
  priceInr: z.number(),
  date: day,
  timeSlot: z.string(),
  address: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  status: z.enum(WASH_STATUSES),
  createdAt: timestamp,
});

export const Profile = z.object({
  fullName: z.string(),
  phone: z.string(),
  emergencyName: z.string(),
  emergencyPhone: z.string(),
  homeAddress: z.string(),
  setupDone: z.boolean(),
});

export const ProfileInput = z.object({
  fullName: z.string().trim().max(80),
  phone: z.string().trim().max(24),
  emergencyName: z.string().trim().max(80).optional(),
  emergencyPhone: z.string().trim().max(24).optional(),
  homeAddress: z.string().trim().max(300).optional(),
  /** Sent once, when the driver finishes or skips the first-run setup. */
  setupDone: z.literal(true).optional(),
});

export const DriveInput = z.object({
  vehicleId: z.uuid(),
  startedAt: timestamp,
  endedAt: timestamp,
  distanceM: z.number().int().min(0),
  maxSpeedKmh: z.number().int().min(0).max(400),
});

export const Drive = DriveInput.extend({
  id: z.uuid(),
  vehicleLabel: z.string(),
});
