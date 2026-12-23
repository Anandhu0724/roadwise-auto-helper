import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Vehicle, VehicleInput } from "@/lib/api-schemas/garage";
import { fromVehicleInput, toVehicle } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/vehicles")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listVehicles",
        output: z.object({ vehicles: z.array(Vehicle) }),
        handler: async ({ supabase }) => {
          const [vehicles, faults] = await Promise.all([
            supabase.from("vehicles").select("*").order("created_at").limit(50),
            supabase
              .from("diagnostic_logs")
              .select("id, vehicle_id, severity, summary")
              .is("resolved_at", null)
              .order("created_at", { ascending: false })
              .limit(500),
          ]);
          if (vehicles.error) throw vehicles.error;
          if (faults.error) throw faults.error;
          return {
            vehicles: vehicles.data.map((row) =>
              toVehicle(
                row,
                faults.data.filter((f) => f.vehicle_id === row.id),
              ),
            ),
          };
        },
      }),
      apiPost({
        name: "createVehicle",
        input: VehicleInput,
        output: Vehicle,
        handler: async ({ input, supabase }) => {
          if (input.lastServiceOdometerKm > input.odometerKm) {
            throw apiError(400, "Odometer at last service can't be more than the current reading.");
          }
          const { data, error } = await supabase
            .from("vehicles")
            .insert(fromVehicleInput(input))
            .select("*")
            .single();
          if (error) throw error;
          return toVehicle(data, []);
        },
      }),
    ),
  },
});
