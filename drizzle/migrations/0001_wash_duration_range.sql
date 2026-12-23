ALTER TABLE public.wash_packages ADD COLUMN duration_max_min int;
UPDATE public.wash_packages p SET duration_min = v.lo, duration_max_min = v.hi, description = v.descr
FROM (VALUES
  ('foam', 30, 45, 'Snow foam pre-soak, pressure rinse, hand wash, wheels, glass and drying'),
  ('interior', 120, 240, 'Deep vacuum, seat shampoo, carpet and roof liner, dashboard and stain treatment'),
  ('detailing', 210, 360, 'Interior deep clean plus clay bar, polish and wax or sealant')
) AS v(id, lo, hi, descr) WHERE p.id = v.id;