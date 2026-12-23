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

export type Vehicle = ListVehiclesOutput["vehicles"][number];
export type Diagnosis = ListDiagnosesOutput["diagnoses"][number];
export type Breakdown = ListBreakdownsOutput["breakdowns"][number];
export type WashBooking = ListWashesOutput["bookings"][number];
export type WashPackage = ListWashesOutput["packages"][number];

export const vehiclesResource = createResource(async () => (await listVehicles()).vehicles);
export const diagnosesResource = createResource(async () => (await listDiagnoses()).diagnoses);
export const breakdownsResource = createResource(async () => (await listBreakdowns()).breakdowns);
export const washesResource = createResource(listWashes);

export type Drive = ListDrivesOutput["drives"][number];
export type Profile = GetProfileOutput;

export const drivesResource = createResource(async () => (await listDrives()).drives);
export const profileResource = createResource(getProfile);
