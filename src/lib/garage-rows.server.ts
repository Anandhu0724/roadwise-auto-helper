// Maps database rows to the shapes the phone app reads.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Breakdown, Diagnosis, Vehicle, VehicleInput } from "@/lib/api-schemas/garage";
import type { Database, Tables, TablesInsert } from "@/integrations/supabase/types";

type Db = SupabaseClient<Database>;

export function vehicleLabel(v: { make: string; model: string; license_plate: string }): string {
  return `${v.make} ${v.model} (${v.license_plate})`;
}

export function toVehicle(
  row: Tables<"vehicles">,
  faults: { id: string; severity: string; summary: string }[],
): z.input<typeof Vehicle> {
  return {
    id: row.id,
    make: row.make,
    model: row.model,
    year: row.year,
    bodyType: row.body_type as z.input<typeof Vehicle>["bodyType"],
    fuelType: row.fuel_type as z.input<typeof Vehicle>["fuelType"],
    transmission: row.transmission as z.input<typeof Vehicle>["transmission"],
    licensePlate: row.license_plate,
    paintColor: row.paint_color,
    odometerKm: row.odometer_km,
    lastServiceOdometerKm: row.last_service_odometer_km,
    insuranceExpiry: row.insurance_expiry,
    pucExpiry: row.puc_expiry,
    lastServiceDate: row.last_service_date,
    openFaults: faults.map((f) => ({
      id: f.id,
      severity: f.severity as "safe" | "caution" | "stop",
      summary: f.summary,
    })),
  };
}

export function fromVehicleInput(v: z.output<typeof VehicleInput>): TablesInsert<"vehicles"> {
  return {
    make: v.make,
    model: v.model,
    year: v.year,
    body_type: v.bodyType,
    fuel_type: v.fuelType,
    transmission: v.transmission,
    license_plate: v.licensePlate.toUpperCase(),
    paint_color: v.paintColor,
    odometer_km: v.odometerKm,
    last_service_odometer_km: v.lastServiceOdometerKm,
    insurance_expiry: v.insuranceExpiry,
    puc_expiry: v.pucExpiry,
    last_service_date: v.lastServiceDate,
  };
}

export async function openFaults(db: Db, vehicleId: string) {
  const { data, error } = await db
    .from("diagnostic_logs")
    .select("id, severity, summary")
    .eq("vehicle_id", vehicleId)
    .is("resolved_at", null)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data;
}

export function toDiagnosis(
  row: Tables<"diagnostic_logs">,
  label: string,
): z.input<typeof Diagnosis> {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleLabel: label,
    symptoms: row.symptoms,
    obdCode: row.obd_code,
    hasPhoto: row.has_photo,
    severity: row.severity as "safe" | "caution" | "stop",
    summary: row.summary,
    causes: row.causes as z.input<typeof Diagnosis>["causes"],
    costMinInr: row.cost_min_inr,
    costMaxInr: row.cost_max_inr,
    diyChecks: row.diy_checks as string[],
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
  };
}

export function toBreakdown(row: Tables<"breakdown_requests">): z.input<typeof Breakdown> {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleLabel: row.vehicle_label,
    latitude: row.latitude,
    longitude: row.longitude,
    faultSummary: row.fault_summary,
    mechanic:
      row.mechanic_name && row.mechanic_latitude != null && row.mechanic_longitude != null
        ? {
            name: row.mechanic_name,
            phone: row.mechanic_phone,
            latitude: row.mechanic_latitude,
            longitude: row.mechanic_longitude,
          }
        : null,
    status: row.status as z.input<typeof Breakdown>["status"],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
