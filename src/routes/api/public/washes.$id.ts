import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { WashBooking } from "@/lib/api-schemas/garage";
import { toWash } from "@/lib/wash-rows.server";

export const Route = createFileRoute("/api/public/washes/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "cancelWash",
        input: z.object({ id: z.uuid() }),
        output: WashBooking,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("carwash_bookings")
            .update({ status: "cancelled" })
            .eq("id", input.id)
            .select("*, wash_packages(name)")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(409, "This booking can no longer be cancelled.");
          return toWash(data, data.wash_packages?.name ?? "");
        },
      }),
    ),
  },
});
