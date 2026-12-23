// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface BookWashInput {
  vehicleId: string;
  packageId: string;
  date: string;
  timeSlot: string;
  address: string;
  latitude: number;
  longitude: number;
}
export interface BookWashOutput {
  id: string;
  vehicleLabel: string;
  packageId: string;
  packageName: string;
  priceInr: number;
  date: string;
  timeSlot: string;
  address: string;
  latitude: number;
  longitude: number;
  status: "requested" | "assigned" | "on_the_way" | "completed" | "cancelled" | "__unknown__";
  createdAt: string;
}
export function bookWash(input: BookWashInput): Promise<BookWashOutput> {
  return api.post<BookWashOutput>(`/api/public/washes`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["requested","assigned","on_the_way","completed","cancelled"]}}}) as BookWashOutput);
}

export interface CancelWashInput {
  id: string;
}
export interface CancelWashOutput {
  id: string;
  vehicleLabel: string;
  packageId: string;
  packageName: string;
  priceInr: number;
  date: string;
  timeSlot: string;
  address: string;
  latitude: number;
  longitude: number;
  status: "requested" | "assigned" | "on_the_way" | "completed" | "cancelled" | "__unknown__";
  createdAt: string;
}
export function cancelWash(input: CancelWashInput): Promise<CancelWashOutput> {
  const { id, ...rest } = input;
  return api.patch<CancelWashOutput>(`/api/public/washes/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["requested","assigned","on_the_way","completed","cancelled"]}}}) as CancelWashOutput);
}

export interface CreateBreakdownInput {
  vehicleId: string | null;
  latitude: number;
  longitude: number;
  faultSummary: string;
  mechanic: {
    name: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  } | null;
}
export interface CreateBreakdownOutput {
  id: string;
  vehicleId: string | null;
  vehicleLabel: string;
  latitude: number;
  longitude: number;
  faultSummary: string;
  mechanic: {
    name: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  } | null;
  status: "sent" | "accepted" | "en_route" | "resolved" | "cancelled" | "__unknown__";
  createdAt: string;
  updatedAt: string;
}
export function createBreakdown(input: CreateBreakdownInput): Promise<CreateBreakdownOutput> {
  return api.post<CreateBreakdownOutput>(`/api/public/breakdowns`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["sent","accepted","en_route","resolved","cancelled"]}}}) as CreateBreakdownOutput);
}

export interface CreateVehicleInput {
  make: string;
  model: string;
  year: number;
  bodyType: "Hatchback" | "Sedan" | "SUV" | "Motorcycle";
  fuelType: "Petrol" | "Diesel" | "EV" | "Hybrid";
  transmission: "Manual" | "Automatic" | "AMT" | "CVT" | "DCT";
  licensePlate: string;
  paintColor: string;
  odometerKm: number;
  lastServiceOdometerKm: number;
  insuranceExpiry: string;
  pucExpiry: string | null;
  lastServiceDate: string;
}
export interface CreateVehicleOutput {
  make: string;
  model: string;
  year: number;
  bodyType: "Hatchback" | "Sedan" | "SUV" | "Motorcycle" | "__unknown__";
  fuelType: "Petrol" | "Diesel" | "EV" | "Hybrid" | "__unknown__";
  transmission: "Manual" | "Automatic" | "AMT" | "CVT" | "DCT" | "__unknown__";
  licensePlate: string;
  paintColor: string;
  odometerKm: number;
  lastServiceOdometerKm: number;
  insuranceExpiry: string;
  pucExpiry: string | null;
  lastServiceDate: string;
  id: string;
  openFaults: {
    id: string;
    severity: "safe" | "caution" | "stop" | "__unknown__";
    summary: string;
  }[];
}
export function createVehicle(input: CreateVehicleInput): Promise<CreateVehicleOutput> {
  return api.post<CreateVehicleOutput>(`/api/public/vehicles`, input).then((data) => _knownEnums(data, {"props":{"bodyType":{"enum":["Hatchback","Sedan","SUV","Motorcycle"]},"fuelType":{"enum":["Petrol","Diesel","EV","Hybrid"]},"transmission":{"enum":["Manual","Automatic","AMT","CVT","DCT"]},"openFaults":{"items":{"props":{"severity":{"enum":["safe","caution","stop"]}}}}}}) as CreateVehicleOutput);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteVehicleInput {
  id: string;
}
export interface DeleteVehicleOutput {
  ok: boolean;
}
export function deleteVehicle(input: DeleteVehicleInput): Promise<DeleteVehicleOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteVehicleOutput>(`/api/public/vehicles/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProfileOutput {
  fullName: string;
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
  homeAddress: string;
  setupDone: boolean;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/account`);
}

export interface ListBreakdownsOutput {
  breakdowns: {
    id: string;
    vehicleId: string | null;
    vehicleLabel: string;
    latitude: number;
    longitude: number;
    faultSummary: string;
    mechanic: {
      name: string;
      phone: string | null;
      latitude: number;
      longitude: number;
    } | null;
    status: "sent" | "accepted" | "en_route" | "resolved" | "cancelled" | "__unknown__";
    createdAt: string;
    updatedAt: string;
  }[];
}
export function listBreakdowns(): Promise<ListBreakdownsOutput> {
  return api.get<ListBreakdownsOutput>(`/api/public/breakdowns`).then((data) => _knownEnums(data, {"props":{"breakdowns":{"items":{"props":{"status":{"enum":["sent","accepted","en_route","resolved","cancelled"]}}}}}}) as ListBreakdownsOutput);
}

export interface ListDiagnosesOutput {
  diagnoses: {
    id: string;
    vehicleId: string;
    vehicleLabel: string;
    symptoms: string;
    obdCode: string | null;
    hasPhoto: boolean;
    severity: "safe" | "caution" | "stop" | "__unknown__";
    summary: string;
    causes: {
      cause: string;
      probability: number;
      explanation: string;
    }[];
    costMinInr: number;
    costMaxInr: number;
    diyChecks: string[];
    resolvedAt: string | null;
    createdAt: string;
  }[];
}
export function listDiagnoses(): Promise<ListDiagnosesOutput> {
  return api.get<ListDiagnosesOutput>(`/api/public/diagnostics`).then((data) => _knownEnums(data, {"props":{"diagnoses":{"items":{"props":{"severity":{"enum":["safe","caution","stop"]}}}}}}) as ListDiagnosesOutput);
}

export interface ListDrivesOutput {
  drives: {
    vehicleId: string;
    startedAt: string;
    endedAt: string;
    distanceM: number;
    maxSpeedKmh: number;
    id: string;
    vehicleLabel: string;
  }[];
}
export function listDrives(): Promise<ListDrivesOutput> {
  return api.get<ListDrivesOutput>(`/api/public/drives`);
}

export interface ListVehiclesOutput {
  vehicles: {
    make: string;
    model: string;
    year: number;
    bodyType: "Hatchback" | "Sedan" | "SUV" | "Motorcycle" | "__unknown__";
    fuelType: "Petrol" | "Diesel" | "EV" | "Hybrid" | "__unknown__";
    transmission: "Manual" | "Automatic" | "AMT" | "CVT" | "DCT" | "__unknown__";
    licensePlate: string;
    paintColor: string;
    odometerKm: number;
    lastServiceOdometerKm: number;
    insuranceExpiry: string;
    pucExpiry: string | null;
    lastServiceDate: string;
    id: string;
    openFaults: {
      id: string;
      severity: "safe" | "caution" | "stop" | "__unknown__";
      summary: string;
    }[];
  }[];
}
export function listVehicles(): Promise<ListVehiclesOutput> {
  return api.get<ListVehiclesOutput>(`/api/public/vehicles`).then((data) => _knownEnums(data, {"props":{"vehicles":{"items":{"props":{"bodyType":{"enum":["Hatchback","Sedan","SUV","Motorcycle"]},"fuelType":{"enum":["Petrol","Diesel","EV","Hybrid"]},"transmission":{"enum":["Manual","Automatic","AMT","CVT","DCT"]},"openFaults":{"items":{"props":{"severity":{"enum":["safe","caution","stop"]}}}}}}}}}) as ListVehiclesOutput);
}

export interface ListWashesOutput {
  packages: {
    id: string;
    name: string;
    description: string;
    priceInr: number;
    durationMin: number;
    durationMaxMin: number | null;
  }[];
  bookings: {
    id: string;
    vehicleLabel: string;
    packageId: string;
    packageName: string;
    priceInr: number;
    date: string;
    timeSlot: string;
    address: string;
    latitude: number;
    longitude: number;
    status: "requested" | "assigned" | "on_the_way" | "completed" | "cancelled" | "__unknown__";
    createdAt: string;
  }[];
}
export function listWashes(): Promise<ListWashesOutput> {
  return api.get<ListWashesOutput>(`/api/public/washes`).then((data) => _knownEnums(data, {"props":{"bookings":{"items":{"props":{"status":{"enum":["requested","assigned","on_the_way","completed","cancelled"]}}}}}}) as ListWashesOutput);
}

export interface RunDiagnosisInput {
  vehicleId: string;
  symptoms: string;
  obdCode?: string;
  photo?: string;
}
export interface RunDiagnosisOutput {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  symptoms: string;
  obdCode: string | null;
  hasPhoto: boolean;
  severity: "safe" | "caution" | "stop" | "__unknown__";
  summary: string;
  causes: {
    cause: string;
    probability: number;
    explanation: string;
  }[];
  costMinInr: number;
  costMaxInr: number;
  diyChecks: string[];
  resolvedAt: string | null;
  createdAt: string;
}
export function runDiagnosis(input: RunDiagnosisInput): Promise<RunDiagnosisOutput> {
  return api.post<RunDiagnosisOutput>(`/api/public/diagnostics`, input).then((data) => _knownEnums(data, {"props":{"severity":{"enum":["safe","caution","stop"]}}}) as RunDiagnosisOutput);
}

export interface SaveDriveInput {
  vehicleId: string;
  startedAt: string;
  endedAt: string;
  distanceM: number;
  maxSpeedKmh: number;
}
export interface SaveDriveOutput {
  drive: {
    vehicleId: string;
    startedAt: string;
    endedAt: string;
    distanceM: number;
    maxSpeedKmh: number;
    id: string;
    vehicleLabel: string;
  };
  odometerKm: number;
}
export function saveDrive(input: SaveDriveInput): Promise<SaveDriveOutput> {
  return api.post<SaveDriveOutput>(`/api/public/drives`, input);
}

export interface SaveProfileInput {
  fullName: string;
  phone: string;
  emergencyName?: string;
  emergencyPhone?: string;
  homeAddress?: string;
  setupDone?: true;
}
export interface SaveProfileOutput {
  fullName: string;
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
  homeAddress: string;
  setupDone: boolean;
}
export function saveProfile(input: SaveProfileInput): Promise<SaveProfileOutput> {
  return api.put<SaveProfileOutput>(`/api/public/account`, input);
}

export interface SetDiagnosisResolvedInput {
  id: string;
  resolved: boolean;
}
export interface SetDiagnosisResolvedOutput {
  id: string;
  vehicleId: string;
  vehicleLabel: string;
  symptoms: string;
  obdCode: string | null;
  hasPhoto: boolean;
  severity: "safe" | "caution" | "stop" | "__unknown__";
  summary: string;
  causes: {
    cause: string;
    probability: number;
    explanation: string;
  }[];
  costMinInr: number;
  costMaxInr: number;
  diyChecks: string[];
  resolvedAt: string | null;
  createdAt: string;
}
export function setDiagnosisResolved(input: SetDiagnosisResolvedInput): Promise<SetDiagnosisResolvedOutput> {
  const { id, ...rest } = input;
  return api.patch<SetDiagnosisResolvedOutput>(`/api/public/diagnostics/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"severity":{"enum":["safe","caution","stop"]}}}) as SetDiagnosisResolvedOutput);
}

export interface UpdateBreakdownInput {
  id: string;
  status?: "sent" | "accepted" | "en_route" | "resolved" | "cancelled";
  mechanic?: {
    name: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  };
}
export interface UpdateBreakdownOutput {
  id: string;
  vehicleId: string | null;
  vehicleLabel: string;
  latitude: number;
  longitude: number;
  faultSummary: string;
  mechanic: {
    name: string;
    phone: string | null;
    latitude: number;
    longitude: number;
  } | null;
  status: "sent" | "accepted" | "en_route" | "resolved" | "cancelled" | "__unknown__";
  createdAt: string;
  updatedAt: string;
}
export function updateBreakdown(input: UpdateBreakdownInput): Promise<UpdateBreakdownOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateBreakdownOutput>(`/api/public/breakdowns/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["sent","accepted","en_route","resolved","cancelled"]}}}) as UpdateBreakdownOutput);
}

export interface UpdateVehicleInput {
  make: string;
  model: string;
  year: number;
  bodyType: "Hatchback" | "Sedan" | "SUV" | "Motorcycle";
  fuelType: "Petrol" | "Diesel" | "EV" | "Hybrid";
  transmission: "Manual" | "Automatic" | "AMT" | "CVT" | "DCT";
  licensePlate: string;
  paintColor: string;
  odometerKm: number;
  lastServiceOdometerKm: number;
  insuranceExpiry: string;
  pucExpiry: string | null;
  lastServiceDate: string;
  id: string;
}
export interface UpdateVehicleOutput {
  make: string;
  model: string;
  year: number;
  bodyType: "Hatchback" | "Sedan" | "SUV" | "Motorcycle" | "__unknown__";
  fuelType: "Petrol" | "Diesel" | "EV" | "Hybrid" | "__unknown__";
  transmission: "Manual" | "Automatic" | "AMT" | "CVT" | "DCT" | "__unknown__";
  licensePlate: string;
  paintColor: string;
  odometerKm: number;
  lastServiceOdometerKm: number;
  insuranceExpiry: string;
  pucExpiry: string | null;
  lastServiceDate: string;
  id: string;
  openFaults: {
    id: string;
    severity: "safe" | "caution" | "stop" | "__unknown__";
    summary: string;
  }[];
}
export function updateVehicle(input: UpdateVehicleInput): Promise<UpdateVehicleOutput> {
  const { id, ...rest } = input;
  return api.put<UpdateVehicleOutput>(`/api/public/vehicles/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"bodyType":{"enum":["Hatchback","Sedan","SUV","Motorcycle"]},"fuelType":{"enum":["Petrol","Diesel","EV","Hybrid"]},"transmission":{"enum":["Manual","Automatic","AMT","CVT","DCT"]},"openFaults":{"items":{"props":{"severity":{"enum":["safe","caution","stop"]}}}}}}) as UpdateVehicleOutput);
}
