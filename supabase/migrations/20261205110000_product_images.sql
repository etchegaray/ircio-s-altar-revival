-- Almacén público para las fotos de los productos de la tienda

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('productos', 'productos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- La lectura va por la URL pública; solo hace falta permitir la subida.
CREATE POLICY "Shop managers can upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'productos'
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestorTienda'))
  );
