import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { Breakdown, BREAKDOWN_STATUSES, Mechanic } from "@/lib/api-schemas/garage";
import { movableFrom } from "@/lib/breakdown-status";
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
          let query = supabase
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
            .eq("id", input.id);
          if (input.status) query = query.in("status", movableFrom(input.status));
          const { data, error } = await query.select("*").maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(409, "This request has already moved on.");
          return toBreakdown(data);
        },
      }),
    ),
  },
});
