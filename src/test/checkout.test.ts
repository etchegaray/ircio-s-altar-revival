import { describe, it, expect } from "vitest";
import {
  escapeHtml, itemsFromMetadata, itemsToMetadata, parseCart, parseDonationAmount, priceCart, uuidFrom,
} from "../../supabase/functions/_shared/checkout";

const products = [{ id: "a", name: "Libro", price: 35 }];

describe("flujo de pago", () => {
  it("usa el precio de la base de datos, no el del navegador", () => {
    const cart = parseCart([{ product_id: "a", quantity: 2, product_price: 0.5 }]);
    expect(priceCart(cart, products)).toEqual([{ product_id: "a", quantity: 2, name: "Libro", unit_amount: 3500 }]);
  });

  it("rechaza carritos y cantidades no válidos", () => {
    for (const bad of [[], [{ product_id: "a", quantity: 0 }], [{ product_id: "a", quantity: -1 }], [{ product_id: "a", quantity: 1.5 }], [{ quantity: 1 }]]) {
      expect(() => parseCart(bad)).toThrow();
    }
    expect(() => priceCart(parseCart([{ product_id: "x", quantity: 1 }]), products)).toThrow();
  });

  it("guarda carritos grandes en metadata sin superar 500 caracteres por valor", () => {
    const items = Array.from({ length: 30 }, () => ({ product_id: crypto.randomUUID(), quantity: 100, unit_amount: 999999 }));
    const meta = itemsToMetadata(items);
    expect(Object.values(meta).every((v) => v.length <= 500)).toBe(true);
    expect(itemsFromMetadata(meta)).toEqual(items);
  });

  it("valida el importe del donativo", () => {
    expect(parseDonationAmount("25.5")).toBe(25.5);
    for (const bad of ["abc", -5, 0, Infinity, 1e9]) expect(() => parseDonationAmount(bad)).toThrow();
  });

  it("genera el mismo id para un aviso repetido", async () => {
    expect(await uuidFrom("cs_1")).toBe(await uuidFrom("cs_1"));
    expect(await uuidFrom("cs_1")).not.toBe(await uuidFrom("cs_2"));
    expect(await uuidFrom("cs_1")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("escapa HTML en los correos", () => {
    expect(escapeHtml('<a href="x">')).not.toMatch(/[<>"]/);
  });
});
