import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/i18n";
import i18n from "i18next";

const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { resetPasswordForEmail, updateUser: vi.fn() } },
}));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: null, isManager: false, loading: false, signIn: vi.fn() }),
}));
vi.mock("@/components/layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const renderAuth = async (hash: string) => {
  window.location.hash = hash;
  vi.resetModules(); // el hash se lee al cargar el módulo
  const { default: Auth } = await import("@/pages/Auth");
  await i18n.changeLanguage("es");
  const i18nFresh = (await import("i18next")).default;
  await import("@/i18n");
  await i18nFresh.changeLanguage("es");
  render(<MemoryRouter><Auth /></MemoryRouter>);
};

describe("recuperación de contraseña", () => {
  beforeEach(cleanup);

  it("envía el correo de recuperación con retorno a /auth", async () => {
    await renderAuth("");
    fireEvent.click(screen.getByText("¿Has olvidado tu contraseña?"));
    fireEvent.change(screen.getByLabelText("Correo electrónico"), { target: { value: "a@example.com" } });
    fireEvent.click(screen.getByText("Enviar enlace"));
    await waitFor(() =>
      expect(resetPasswordForEmail).toHaveBeenCalledWith("a@example.com", { redirectTo: `${window.location.origin}/auth` }),
    );
  });

  it("al volver desde el enlace pide la contraseña nueva", async () => {
    await renderAuth("#access_token=x&type=recovery");
    expect(screen.getByText("Escribe tu contraseña nueva.")).toBeTruthy();
    expect(screen.getByLabelText("Confirmar contraseña")).toBeTruthy();
  });
});
