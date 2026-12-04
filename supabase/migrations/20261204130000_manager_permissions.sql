-- Permisos de escritura para los roles de gestor (se suman a los de admin)

-- Eventos
CREATE POLICY "Event managers can manage events" ON public.events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorEventos'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorEventos'));

CREATE POLICY "Event managers can delete registrations" ON public.event_registrations
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'gestorEventos'));

-- Tienda
CREATE POLICY "Shop managers can manage products" ON public.products
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorTienda'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorTienda'));

CREATE POLICY "Shop managers can manage orders" ON public.orders
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorTienda'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorTienda'));

CREATE POLICY "Shop managers can view order items" ON public.order_items
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'gestorTienda'));

CREATE POLICY "Shop managers can manage shop settings" ON public.shop_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorTienda'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorTienda'));

-- Cuentas
CREATE POLICY "Account managers can manage donations" ON public.donations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorCuentas'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorCuentas'));

CREATE POLICY "Account managers can manage expenses" ON public.expenses
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorCuentas'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorCuentas'));

CREATE POLICY "Account managers can manage campaign settings" ON public.campaign_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'gestorCuentas'))
  WITH CHECK (public.has_role(auth.uid(), 'gestorCuentas'));
