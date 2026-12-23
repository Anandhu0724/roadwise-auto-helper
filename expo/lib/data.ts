import {
  getProfile,
  listBreakdowns,
  listDrives,
  listDiagnoses,
  listVehicles,
  listWashes,
  type GetProfileOutput,
  type ListBreakdownsOutput,
  type ListDrivesOutput,
  type ListDiagnosesOutput,
  type ListVehiclesOutput,
  type ListWashesOutput,
} from "./api.gen";
import { createResource } from "./resource";
import {
  sampled,
  sampleBreakdowns,
  sampleDiagnoses,
  sampleDrives,
  sampleProfile,
  sampleVehicles,
  sampleWashes,
} from "./sample-data";

export type Vehicle = ListVehiclesOutput["vehicles"][number];
export type Diagnosis = ListDiagnosesOutput["diagnoses"][number];
export type Breakdown = ListBreakdownsOutput["breakdowns"][number];
export type WashBooking = ListWashesOutput["bookings"][number];
export type WashPackage = ListWashesOutput["packages"][number];

export const vehiclesResource = createResource(
  sampled(async () => (await listVehicles()).vehicles, sampleVehicles),
);
export const diagnosesResource = createResource(
  sampled(async () => (await listDiagnoses()).diagnoses, sampleDiagnoses),
);
export const breakdownsResource = createResource(
  sampled(async () => (await listBreakdowns()).breakdowns, sampleBreakdowns),
);
export const washesResource = createResource(sampled(listWashes, sampleWashes));

export type Drive = ListDrivesOutput["drives"][number];
export type Profile = GetProfileOutput;

export const drivesResource = createResource(
  sampled(async () => (await listDrives()).drives, sampleDrives),
);
/** The driver's details, or the sample driver's while sample data is on. */
export const loadProfile = sampled(getProfile, sampleProfile);
export const profileResource = createResource(loadProfile);
