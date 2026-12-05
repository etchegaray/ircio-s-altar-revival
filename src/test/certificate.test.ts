import { describe, it, expect } from "vitest";
import { isValidNif, parseCertificate } from "../../supabase/functions/_shared/checkout";

// Identificadores ficticios de ejemplo.
describe("certificado de donación", () => {
  it("comprueba DNI, NIE y CIF", () => {
    for (const ok of ["12345678Z", "12.345.678-z", "X1234567L", "A58818501"]) expect(isValidNif(ok)).toBe(true);
    for (const bad of ["12345678A", "X1234567A", "A58818502", "", "hola"]) expect(isValidNif(bad)).toBe(false);
  });

  it("exige domicilio completo solo si se pide", () => {
    expect(parseCertificate(undefined)).toBeNull();
    expect(() => parseCertificate({ nif: "12345678Z", address: " ", postal_code: "1", city: "x" })).toThrow();
    expect(parseCertificate({ nif: "12345678-z", address: "Calle 1", postal_code: "26200", city: "Haro" })?.nif).toBe("12345678Z");
  });
});
