import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import type { Tables } from "@/integrations/supabase/types";
import { Profile, ProfileInput } from "@/lib/api-schemas/garage";

function toProfile(row: Tables<"profiles"> | null): z.input<typeof Profile> {
  return {
    fullName: row?.full_name ?? "",
    phone: row?.phone ?? "",
    emergencyName: row?.emergency_name ?? "",
    emergencyPhone: row?.emergency_phone ?? "",
    homeAddress: row?.home_address ?? "",
    setupDone: row?.setup_completed_at != null,
  };
}

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
          if (error) throw error;
          return toProfile(data);
        },
      }),
      apiPut({
        name: "saveProfile",
        input: ProfileInput,
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .upsert({
              id: userId,
              full_name: input.fullName,
              phone: input.phone,
              ...(input.emergencyName !== undefined && { emergency_name: input.emergencyName }),
              ...(input.emergencyPhone !== undefined && { emergency_phone: input.emergencyPhone }),
              ...(input.homeAddress !== undefined && { home_address: input.homeAddress }),
              ...(input.setupDone && { setup_completed_at: new Date().toISOString() }),
            })
            .select("*")
            .single();
          if (error) throw error;
          return toProfile(data);
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ ok: z.boolean() }),
        handler: async ({ userId }) => {
          // Only ever the verified caller's own rows. Deleting the account also removes the profile,
          // and deleting vehicles removes their diagnostic logs.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const removals = [
            await supabaseAdmin.from("drives").delete().eq("user_id", userId),
            await supabaseAdmin.from("carwash_bookings").delete().eq("user_id", userId),
            await supabaseAdmin.from("breakdown_requests").delete().eq("user_id", userId),
            await supabaseAdmin.from("vehicles").delete().eq("user_id", userId),
          ];
          for (const { error } of removals) if (error) throw error;
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
