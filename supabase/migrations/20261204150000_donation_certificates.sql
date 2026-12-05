-- Datos fiscales de quienes piden certificado. Nunca de lectura pública.
CREATE TABLE public.donation_certificates (
  donation_id uuid PRIMARY KEY REFERENCES public.donations(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  nif text NOT NULL,
  address text NOT NULL,
  postal_code text NOT NULL,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.donation_certificates ENABLE ROW LEVEL SECURITY;

-- Solo escribe el webhook (service role); aquí solo se concede lectura.
CREATE POLICY "Admins can view donation certificates" ON public.donation_certificates
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Accounts managers can view donation certificates" ON public.donation_certificates
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'gestorCuentas'));
