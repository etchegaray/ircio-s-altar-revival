import { describe, expect, it } from "vitest";
import { buildDonationHtml } from "../../supabase/functions/_shared/email";

const base = { donor_name: "Ana <b>", amount: 10, date: "2026-12-04" };

describe("correo de donativo", () => {
  it("muestra importe y fecha y escapa el nombre", () => {
    const html = buildDonationHtml({ ...base, certificate_requested: false });
    expect(html).toContain("10.00 €");
    expect(html).toContain("04/12/2026");
    expect(html).not.toContain("Ana <b>");
    expect(html).not.toContain("certificado");
  });

  it("avisa de que no es el certificado cuando se pidió", () => {
    const html = buildDonationHtml({ ...base, certificate_requested: true });
    expect(html).toContain("Este correo no es el certificado");
  });
});
