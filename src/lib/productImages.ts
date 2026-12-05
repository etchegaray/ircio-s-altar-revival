import { supabase } from '@/integrations/supabase/client';

// Deben coincidir con los límites del bucket (migración product_images).
export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export class InvalidImageError extends Error {}

/** Sube la foto al bucket público "productos" y devuelve su URL. */
export const uploadProductImage = async (file: File): Promise<string> => {
  if (!PRODUCT_IMAGE_TYPES.includes(file.type) || file.size > MAX_BYTES) {
    throw new InvalidImageError();
  }
  const extension = file.type.split('/')[1];
  const path = `${crypto.randomUUID()}.${extension}`;
  const bucket = supabase.storage.from('productos');
  const { error } = await bucket.upload(path, file, { contentType: file.type });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
};
