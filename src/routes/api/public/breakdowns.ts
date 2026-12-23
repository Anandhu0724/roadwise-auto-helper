import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Breakdown, Mechanic } from "@/lib/api-schemas/garage";
import { toBreakdown, vehicleLabel } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/breakdowns")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBreakdowns",
        output: z.object({ breakdowns: z.array(Breakdown) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("breakdown_requests")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(20);
          if (error) throw error;
          return { breakdowns: data.map(toBreakdown) };
        },
      }),
      apiPost({
        name: "createBreakdown",
        input: z.object({
          vehicleId: z.uuid().nullable(),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
          faultSummary: z.string().max(600),
          mechanic: Mechanic.nullable(),
        }),
        output: Breakdown,
        handler: async ({ input, supabase }) => {
          let label = "";
          if (input.vehicleId) {
            const { data } = await supabase
              .from("vehicles")
              .select("make, model, license_plate")
              .eq("id", input.vehicleId)
              .maybeSingle();
            if (data) label = vehicleLabel(data);
          }
          const { data, error } = await supabase
            .from("breakdown_requests")
            .insert({
              vehicle_id: input.vehicleId,
              vehicle_label: label,
              latitude: input.latitude,
              longitude: input.longitude,
              fault_summary: input.faultSummary,
              mechanic_name: input.mechanic?.name ?? null,
              mechanic_phone: input.mechanic?.phone ?? null,
              mechanic_latitude: input.mechanic?.latitude ?? null,
              mechanic_longitude: input.mechanic?.longitude ?? null,
            })
            .select("*")
            .single();
          if (error) throw error;
          return toBreakdown(data);
        },
      }),
    ),
  },
});
