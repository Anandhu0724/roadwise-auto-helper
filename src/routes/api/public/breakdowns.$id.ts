import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPatch } from "@/lib/api-route";
import { Breakdown, BREAKDOWN_STATUSES, Mechanic } from "@/lib/api-schemas/garage";
import { toBreakdown } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/breakdowns/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateBreakdown",
        input: z.object({
          id: z.uuid(),
          status: z.enum(BREAKDOWN_STATUSES).optional(),
          mechanic: Mechanic.optional(),
        }),
        output: Breakdown,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("breakdown_requests")
            .update({
              ...(input.status ? { status: input.status } : {}),
              ...(input.mechanic
                ? {
                    mechanic_name: input.mechanic.name,
                    mechanic_phone: input.mechanic.phone,
                    mechanic_latitude: input.mechanic.latitude,
                    mechanic_longitude: input.mechanic.longitude,
                  }
                : {}),
              updated_at: new Date().toISOString(),
            })
            .eq("id", input.id)
            .select("*")
            .single();
          if (error) throw error;
          return toBreakdown(data);
        },
      }),
    ),
  },
});
