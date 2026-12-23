import type { z } from "zod/v4";

import type { WashBooking } from "@/lib/api-schemas/garage";
import type { Tables } from "@/integrations/supabase/types";

export function toWash(
  row: Tables<"carwash_bookings">,
  packageName: string,
): z.input<typeof WashBooking> {
  return {
    id: row.id,
    vehicleLabel: row.vehicle_label,
    packageId: row.package_id,
    packageName,
    priceInr: row.price_inr,
    date: row.scheduled_date,
    timeSlot: row.time_slot,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status as z.input<typeof WashBooking>["status"],
    createdAt: row.created_at,
  };
}
