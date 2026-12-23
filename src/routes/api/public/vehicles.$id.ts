import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPut } from "@/lib/api-route";
import { Vehicle, VehicleInput } from "@/lib/api-schemas/garage";
import { fromVehicleInput, openFaults, toVehicle } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/vehicles/$id")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "updateVehicle",
        input: VehicleInput.extend({ id: z.uuid() }),
        output: Vehicle,
        handler: async ({ input, supabase }) => {
          if (input.lastServiceOdometerKm > input.odometerKm) {
            throw apiError(400, "Odometer at last service can't be more than the current reading.");
          }
          const { data, error } = await supabase
            .from("vehicles")
            .update(fromVehicleInput(input))
            .eq("id", input.id)
            .select("*")
            .single();
          if (error) throw error;
          return toVehicle(data, await openFaults(supabase, data.id));
        },
      }),
      apiDelete({
        name: "deleteVehicle",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("vehicles").delete().eq("id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
