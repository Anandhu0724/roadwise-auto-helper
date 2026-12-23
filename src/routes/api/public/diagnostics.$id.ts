import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPatch } from "@/lib/api-route";
import { Diagnosis } from "@/lib/api-schemas/garage";
import { toDiagnosis, vehicleLabel } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/diagnostics/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "setDiagnosisResolved",
        input: z.object({ id: z.uuid(), resolved: z.boolean() }),
        output: Diagnosis,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("diagnostic_logs")
            .update({ resolved_at: input.resolved ? new Date().toISOString() : null })
            .eq("id", input.id)
            .select("*, vehicles(make, model, license_plate)")
            .single();
          if (error) throw error;
          return toDiagnosis(data, data.vehicles ? vehicleLabel(data.vehicles) : "");
        },
      }),
    ),
  },
});
