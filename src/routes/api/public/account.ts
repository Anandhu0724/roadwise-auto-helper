import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { Profile } from "@/lib/api-schemas/garage";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .select("full_name, phone")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          return { fullName: data?.full_name ?? "", phone: data?.phone ?? "" };
        },
      }),
      apiPut({
        name: "saveProfile",
        input: z.object({ fullName: z.string().trim().max(80), phone: z.string().trim().max(24) }),
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase
            .from("profiles")
            .upsert({ id: userId, full_name: input.fullName, phone: input.phone });
          if (error) throw error;
          return input;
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
