-- Los nombres y correos de las inscripciones solo los leen admin y gestor de eventos.
-- La web pública obtiene únicamente el número de inscritos por evento.
CREATE OR REPLACE FUNCTION public.event_registration_counts()
RETURNS TABLE (event_id uuid, attendees bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.event_id, count(*) FROM public.event_registrations r GROUP BY r.event_id
$$;

REVOKE ALL ON FUNCTION public.event_registration_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.event_registration_counts() TO anon, authenticated;

DROP POLICY "Public can view registrations" ON public.event_registrations;

CREATE POLICY "Admins can view registrations" ON public.event_registrations
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Event managers can view registrations" ON public.event_registrations
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'gestorEventos'));
