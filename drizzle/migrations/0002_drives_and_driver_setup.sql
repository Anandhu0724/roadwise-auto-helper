ALTER TABLE public.profiles
  ADD COLUMN emergency_name text NOT NULL DEFAULT '',
  ADD COLUMN emergency_phone text NOT NULL DEFAULT '',
  ADD COLUMN home_address text NOT NULL DEFAULT '',
  ADD COLUMN setup_completed_at timestamptz;

ALTER TABLE public.vehicles ADD COLUMN drive_carry_m int NOT NULL DEFAULT 0;

CREATE TABLE public.drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL,
  ended_at timestamptz NOT NULL,
  distance_m int NOT NULL CHECK (distance_m >= 0),
  max_speed_kmh int NOT NULL DEFAULT 0 CHECK (max_speed_kmh >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ended_at > started_at)
);
CREATE INDEX drives_user_idx ON public.drives (user_id, started_at DESC);
CREATE INDEX drives_vehicle_idx ON public.drives (vehicle_id);
GRANT SELECT, INSERT ON public.drives TO authenticated;
GRANT ALL ON public.drives TO service_role;
ALTER TABLE public.drives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own drives read" ON public.drives FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own drives insert" ON public.drives FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND vehicle_id IN (SELECT id FROM public.vehicles WHERE user_id = (select auth.uid())));

-- Each saved drive adds to its vehicle's odometer; leftover metres carry to the next drive.
CREATE FUNCTION public.add_drive_to_odometer() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE public.vehicles
  SET odometer_km = odometer_km + (drive_carry_m + NEW.distance_m) / 1000,
      drive_carry_m = (drive_carry_m + NEW.distance_m) % 1000
  WHERE id = NEW.vehicle_id;
  RETURN NEW;
END $$;
CREATE TRIGGER drives_odometer AFTER INSERT ON public.drives FOR EACH ROW EXECUTE FUNCTION public.add_drive_to_odometer();