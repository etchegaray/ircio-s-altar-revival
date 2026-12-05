// Lógica pura del flujo de pago (sin dependencias de Deno, para poder probarla).

export const MAX_LINES = 30; // Stripe admite 50 claves de metadata por sesión
export const MAX_QUANTITY = 100;
export const MIN_DONATION = 1;
export const MAX_DONATION = 50000;

export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface RequestedItem {
  product_id: string;
  quantity: number;
}

export interface PricedItem {
  product_id: string;
  quantity: number;
  unit_amount: number; // céntimos
}

/** Valida el carrito recibido y agrupa productos repetidos. Ignora nombre y precio del navegador. */
export function parseCart(items: unknown): RequestedItem[] {
  if (!Array.isArray(items) || items.length === 0) throw new Error("Empty cart");

  const quantities = new Map<string, number>();
  for (const item of items) {
    const { product_id, quantity } = (item ?? {}) as Partial<RequestedItem>;
    if (typeof product_id !== "string" || !product_id) throw new Error("Invalid product");
    if (!Number.isInteger(quantity) || quantity! < 1) throw new Error("Invalid quantity");
    quantities.set(product_id, (quantities.get(product_id) ?? 0) + quantity!);
  }

  if (quantities.size > MAX_LINES) throw new Error("Too many products");
  return [...quantities].map(([product_id, quantity]) => {
    if (quantity > MAX_QUANTITY) throw new Error("Invalid quantity");
    return { product_id, quantity };
  });
}

/** Asigna a cada línea el precio de la base de datos. */
export function priceCart(cart: RequestedItem[], products: Product[]) {
  return cart.map(({ product_id, quantity }) => {
    const product = products.find((p) => p.id === product_id);
    if (!product) throw new Error("Product not available");
    return { product_id, quantity, name: product.name, unit_amount: Math.round(Number(product.price) * 100) };
  });
}

/** Una clave de metadata por línea: Stripe limita cada valor a 500 caracteres. */
export function itemsToMetadata(items: PricedItem[]): Record<string, string> {
  return Object.fromEntries(
    items.map((i, n) => [`item_${n}`, `${i.product_id}|${i.quantity}|${i.unit_amount}`]),
  );
}

export function itemsFromMetadata(meta: Record<string, string>): PricedItem[] {
  const items: PricedItem[] = [];
  for (let n = 0; meta[`item_${n}`]; n++) {
    const [product_id, quantity, unit_amount] = meta[`item_${n}`].split("|");
    items.push({ product_id, quantity: Number(quantity), unit_amount: Number(unit_amount) });
  }
  return items;
}

export const clip = (value: unknown) => String(value ?? "").slice(0, 500);

export function parseDonationAmount(value: unknown): number {
  const amount = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(amount) || amount < MIN_DONATION || amount > MAX_DONATION) {
    throw new Error("Invalid amount");
  }
  return amount;
}

/** UUID estable derivado de la sesión de Stripe: un aviso repetido choca con la clave primaria. */
export async function uuidFrom(seed: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(seed)));
  const bytes = hash.slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const NIF_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";

export const normalizeNif = (value: unknown) => String(value ?? "").toUpperCase().replace(/[\s.-]/g, "");

/** Comprueba el carácter de control de un DNI, NIE o CIF. */
export function isValidNif(value: unknown): boolean {
  const nif = normalizeNif(value);

  if (/^[XYZ\d]\d{7}[A-Z]$/.test(nif)) {
    const number = Number(nif.slice(0, 8).replace(/^[XYZ]/, (c) => String("XYZ".indexOf(c))));
    return NIF_LETTERS[number % 23] === nif[8];
  }

  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(nif)) {
    const sum = [...nif.slice(1, 8)].reduce((total, char, i) => {
      const n = Number(char) * (i % 2 === 0 ? 2 : 1);
      return total + Math.floor(n / 10) + (n % 10);
    }, 0);
    const control = (10 - (sum % 10)) % 10;
    return nif[8] === String(control) || nif[8] === "JABCDEFGHI"[control];
  }

  return false;
}

export interface CertificateData {
  nif: string;
  address: string;
  postal_code: string;
  city: string;
}

/** Datos para el certificado de donación; null si no se ha pedido. */
export function parseCertificate(value: unknown): CertificateData | null {
  if (value === undefined || value === null) return null;
  const data = value as Partial<CertificateData>;
  if (!isValidNif(data.nif)) throw new Error("Invalid NIF");
  const text = (v: unknown) => clip(String(v ?? "").trim());
  const result = {
    nif: normalizeNif(data.nif),
    address: text(data.address),
    postal_code: text(data.postal_code),
    city: text(data.city),
  };
  if (!result.address || !result.postal_code || !result.city) throw new Error("Missing address");
  return result;
}
