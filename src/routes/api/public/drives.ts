import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Drive, DriveInput } from "@/lib/api-schemas/garage";
import { driveProblem } from "@/lib/drive-rules";
import { vehicleLabel } from "@/lib/garage-rows.server";
import type { Tables } from "@/integrations/supabase/types";

type Label = { make: string; model: string; license_plate: string } | null;

function toDrive(row: Tables<"drives">, vehicle: Label): z.input<typeof Drive> {
  return {
    id: row.id,
    vehicleId: row.vehicle_id,
    vehicleLabel: vehicle ? vehicleLabel(vehicle) : "",
    startedAt: row.started_at,
    endedAt: row.ended_at,
    distanceM: row.distance_m,
    maxSpeedKmh: row.max_speed_kmh,
  };
}

export const Route = createFileRoute("/api/public/drives")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listDrives",
        output: z.object({ drives: z.array(Drive) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("drives")
            .select("*, vehicles(make, model, license_plate)")
            .order("started_at", { ascending: false })
            .order("id")
            .limit(30);
          if (error) throw error;
          return { drives: data.map((row) => toDrive(row, row.vehicles)) };
        },
      }),
      apiPost({
        name: "saveDrive",
        input: DriveInput,
        output: z.object({ drive: Drive, odometerKm: z.number() }),
        handler: async ({ input, supabase }) => {
          const problem = driveProblem(input, new Date());
          if (problem) throw apiError(400, problem);
          // The database adds the distance to the vehicle's odometer as the drive is saved.
          const { data, error } = await supabase
            .from("drives")
            .insert({
              vehicle_id: input.vehicleId,
              started_at: input.startedAt,
              ended_at: input.endedAt,
              distance_m: input.distanceM,
              max_speed_kmh: input.maxSpeedKmh,
            })
            .select("*")
            .single();
          if (error) throw error;
          const vehicle = await supabase
            .from("vehicles")
            .select("make, model, license_plate, odometer_km")
            .eq("id", input.vehicleId)
            .single();
          if (vehicle.error) throw vehicle.error;
          return { drive: toDrive(data, vehicle.data), odometerKm: vehicle.data.odometer_km };
        },
      }),
    ),
  },
});
