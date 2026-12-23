import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Diagnosis } from "@/lib/api-schemas/garage";
import { diagnose } from "@/lib/diagnose.server";
import { toDiagnosis, vehicleLabel } from "@/lib/garage-rows.server";

export const Route = createFileRoute("/api/public/diagnostics")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listDiagnoses",
        output: z.object({ diagnoses: z.array(Diagnosis) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("diagnostic_logs")
            .select("*, vehicles(make, model, license_plate)")
            .order("created_at", { ascending: false })
            .limit(50);
          if (error) throw error;
          return {
            diagnoses: data.map((row) =>
              toDiagnosis(row, row.vehicles ? vehicleLabel(row.vehicles) : ""),
            ),
          };
        },
      }),
      apiPost({
        name: "runDiagnosis",
        input: z.object({
          vehicleId: z.uuid(),
          symptoms: z.string().trim().min(3).max(1000),
          obdCode: z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^[PBCU][0-9A-F]{4}$/)
            .optional(),
          // A JPEG data URL, already downscaled by the phone to stay under the request limit.
          photo: z.string().startsWith("data:image/jpeg;base64,").max(900_000).optional(),
        }),
        output: Diagnosis,
        handler: async ({ input, supabase }) => {
          const { data: v, error: vehicleError } = await supabase
            .from("vehicles")
            .select("*")
            .eq("id", input.vehicleId)
            .maybeSingle();
          if (vehicleError) throw vehicleError;
          if (!v) throw apiError(404, "That vehicle is no longer in your garage.");

          const result = await diagnose({
            photo: input.photo,
            description: [
              `Vehicle: ${v.year} ${v.make} ${v.model}, ${v.body_type}, ${v.fuel_type}, ${v.transmission}.`,
              `Odometer: ${v.odometer_km} km; ${v.odometer_km - v.last_service_odometer_km} km since the last service on ${v.last_service_date}.`,
              `Symptoms: ${input.symptoms}`,
              input.obdCode ? `OBD-II code: ${input.obdCode}` : "",
              input.photo ? "A photo from the driver is attached." : "",
            ]
              .filter(Boolean)
              .join("\n"),
          });

          const { data, error } = await supabase
            .from("diagnostic_logs")
            .insert({
              vehicle_id: v.id,
              symptoms: input.symptoms,
              obd_code: input.obdCode ?? null,
              has_photo: Boolean(input.photo),
              severity: result.severity,
              summary: result.summary,
              causes: result.causes,
              cost_min_inr: Math.round(result.cost_min_inr),
              cost_max_inr: Math.round(result.cost_max_inr),
              diy_checks: result.diy_checks,
              // Nothing wrong found, so it never counts against the vehicle's health.
              resolved_at: result.causes.length === 0 ? new Date().toISOString() : null,
            })
            .select("*")
            .single();
          if (error) throw error;
          return toDiagnosis(data, vehicleLabel(v));
        },
      }),
    ),
  },
});
