import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { WashBooking, WashPackage } from "@/lib/api-schemas/garage";
import { vehicleLabel } from "@/lib/garage-rows.server";
import { toWash } from "@/lib/wash-rows.server";

export const Route = createFileRoute("/api/public/washes")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listWashes",
        output: z.object({ packages: z.array(WashPackage), bookings: z.array(WashBooking) }),
        handler: async ({ supabase }) => {
          const [packages, bookings] = await Promise.all([
            supabase.from("wash_packages").select("*").order("sort_order"),
            supabase
              .from("carwash_bookings")
              .select("*, wash_packages(name)")
              .order("created_at", { ascending: false })
              .limit(30),
          ]);
          if (packages.error) throw packages.error;
          if (bookings.error) throw bookings.error;
          return {
            packages: packages.data.map((p) => ({
              id: p.id,
              name: p.name,
              description: p.description,
              priceInr: p.price_inr,
              durationMin: p.duration_min,
              durationMaxMin: p.duration_max_min,
            })),
            bookings: bookings.data.map((b) => toWash(b, b.wash_packages?.name ?? "")),
          };
        },
      }),
      apiPost({
        name: "bookWash",
        input: z.object({
          vehicleId: z.uuid(),
          packageId: z.string().max(20),
          date: z.iso.date(),
          timeSlot: z.string().min(1).max(30),
          address: z.string().trim().min(5).max(300),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
        }),
        output: WashBooking,
        handler: async ({ input, supabase }) => {
          // Yesterday in UTC still covers "today" for every time zone ahead of or behind it.
          const earliest = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
          if (input.date < earliest) throw apiError(400, "Pick today or a later date.");
          const { data: vehicle } = await supabase
            .from("vehicles")
            .select("make, model, license_plate")
            .eq("id", input.vehicleId)
            .maybeSingle();
          if (!vehicle) throw apiError(404, "That vehicle is no longer in your garage.");
          const { data, error } = await supabase
            .from("carwash_bookings")
            .insert({
              vehicle_id: input.vehicleId,
              vehicle_label: vehicleLabel(vehicle),
              package_id: input.packageId,
              scheduled_date: input.date,
              time_slot: input.timeSlot,
              address: input.address,
              latitude: input.latitude,
              longitude: input.longitude,
            })
            .select("*, wash_packages(name)")
            .single();
          if (error) throw error;
          return toWash(data, data.wash_packages?.name ?? "");
        },
      }),
    ),
  },
});
