
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- profiles (the app's "users" table; the account itself lives in auth)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 80),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 24),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''), 80))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  make text NOT NULL CHECK (char_length(make) BETWEEN 1 AND 40),
  model text NOT NULL CHECK (char_length(model) BETWEEN 1 AND 40),
  year int NOT NULL CHECK (year BETWEEN 1950 AND 2100),
  body_type text NOT NULL CHECK (body_type IN ('Hatchback','Sedan','SUV','Motorcycle')),
  fuel_type text NOT NULL CHECK (fuel_type IN ('Petrol','Diesel','EV','Hybrid')),
  transmission text NOT NULL CHECK (transmission IN ('Manual','Automatic','AMT','CVT','DCT')),
  license_plate text NOT NULL CHECK (char_length(license_plate) BETWEEN 1 AND 16),
  paint_color text NOT NULL DEFAULT '#1F6BFF' CHECK (paint_color ~ '^#[0-9A-Fa-f]{6}$'),
  odometer_km int NOT NULL CHECK (odometer_km >= 0),
  last_service_odometer_km int NOT NULL CHECK (last_service_odometer_km >= 0),
  insurance_expiry date NOT NULL,
  puc_expiry date,
  last_service_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vehicles_user_idx ON public.vehicles (user_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own vehicles" ON public.vehicles FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER vehicles_updated BEFORE UPDATE ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.diagnostic_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  symptoms text NOT NULL CHECK (char_length(symptoms) <= 1000),
  obd_code text,
  has_photo boolean NOT NULL DEFAULT false,
  severity text NOT NULL CHECK (severity IN ('safe','caution','stop')),
  summary text NOT NULL,
  causes jsonb NOT NULL DEFAULT '[]',
  cost_min_inr int NOT NULL,
  cost_max_inr int NOT NULL,
  diy_checks jsonb NOT NULL DEFAULT '[]',
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diagnostic_logs_user_idx ON public.diagnostic_logs (user_id, created_at DESC);
CREATE INDEX diagnostic_logs_vehicle_idx ON public.diagnostic_logs (vehicle_id);
GRANT SELECT, INSERT, DELETE ON public.diagnostic_logs TO authenticated;
GRANT UPDATE (resolved_at) ON public.diagnostic_logs TO authenticated;
GRANT ALL ON public.diagnostic_logs TO service_role;
ALTER TABLE public.diagnostic_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own logs read" ON public.diagnostic_logs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own logs insert" ON public.diagnostic_logs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND vehicle_id IN (SELECT id FROM public.vehicles WHERE user_id = (select auth.uid())));
CREATE POLICY "own logs update" ON public.diagnostic_logs FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own logs delete" ON public.diagnostic_logs FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.breakdown_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  vehicle_label text NOT NULL DEFAULT '',
  fault_summary text NOT NULL DEFAULT '',
  mechanic_name text,
  mechanic_phone text,
  mechanic_latitude double precision,
  mechanic_longitude double precision,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','en_route','resolved','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX breakdown_requests_user_idx ON public.breakdown_requests (user_id, created_at DESC);
CREATE INDEX breakdown_requests_vehicle_idx ON public.breakdown_requests (vehicle_id);
GRANT SELECT, INSERT, UPDATE ON public.breakdown_requests TO authenticated;
GRANT ALL ON public.breakdown_requests TO service_role;
ALTER TABLE public.breakdown_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own breakdowns read" ON public.breakdown_requests FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own breakdowns insert" ON public.breakdown_requests FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND (vehicle_id IS NULL OR vehicle_id IN (SELECT id FROM public.vehicles WHERE user_id = (select auth.uid()))));
CREATE POLICY "own breakdowns update" ON public.breakdown_requests FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE TRIGGER breakdowns_updated BEFORE UPDATE ON public.breakdown_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.wash_packages (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  price_inr int NOT NULL CHECK (price_inr >= 0),
  duration_min int NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);
GRANT SELECT ON public.wash_packages TO authenticated;
GRANT ALL ON public.wash_packages TO service_role;
ALTER TABLE public.wash_packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "packages readable" ON public.wash_packages FOR SELECT TO authenticated USING (true);
INSERT INTO public.wash_packages (id, name, description, price_inr, duration_min, sort_order) VALUES
  ('foam', 'Exterior Foam Wash', 'Snow foam, hand wash, wheels and glass', 499, 45, 1),
  ('interior', 'Interior Deep Clean', 'Vacuum, upholstery shampoo, dashboard and vents', 999, 90, 2),
  ('detailing', 'Full Detailing', 'Inside and out, clay bar, polish and wax', 2499, 240, 3);

CREATE TABLE public.carwash_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  vehicle_id uuid REFERENCES public.vehicles(id) ON DELETE SET NULL,
  vehicle_label text NOT NULL DEFAULT '',
  package_id text NOT NULL REFERENCES public.wash_packages(id),
  price_inr int NOT NULL DEFAULT 0,
  scheduled_date date NOT NULL,
  time_slot text NOT NULL,
  address text NOT NULL CHECK (char_length(address) BETWEEN 1 AND 300),
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','assigned','on_the_way','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX carwash_bookings_user_idx ON public.carwash_bookings (user_id, scheduled_date DESC);
CREATE INDEX carwash_bookings_vehicle_idx ON public.carwash_bookings (vehicle_id);
CREATE INDEX carwash_bookings_package_idx ON public.carwash_bookings (package_id);
GRANT SELECT, INSERT ON public.carwash_bookings TO authenticated;
GRANT UPDATE (status) ON public.carwash_bookings TO authenticated;
GRANT ALL ON public.carwash_bookings TO service_role;
ALTER TABLE public.carwash_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own washes read" ON public.carwash_bookings FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own washes insert" ON public.carwash_bookings FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND status = 'requested' AND (vehicle_id IS NULL OR vehicle_id IN (SELECT id FROM public.vehicles WHERE user_id = (select auth.uid()))));
CREATE POLICY "own washes cancel" ON public.carwash_bookings FOR UPDATE TO authenticated USING (user_id = (select auth.uid()) AND status IN ('requested','assigned')) WITH CHECK (user_id = (select auth.uid()) AND status = 'cancelled');
CREATE TRIGGER washes_updated BEFORE UPDATE ON public.carwash_bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.set_wash_price() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  SELECT price_inr INTO NEW.price_inr FROM public.wash_packages WHERE id = NEW.package_id;
  RETURN NEW;
END $$;
CREATE TRIGGER washes_price BEFORE INSERT ON public.carwash_bookings FOR EACH ROW EXECUTE FUNCTION public.set_wash_price();
