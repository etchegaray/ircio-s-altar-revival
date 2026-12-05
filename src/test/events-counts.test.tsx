import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "@/i18n";
import Events from "@/pages/Events";

const from = vi.fn(() => ({
  select: () => ({
    order: async () => ({
      data: [{ id: "e1", title: "Concierto", date: "2027-01-10", time: null, location: null, description: null, max_attendees: 2 }],
      error: null,
    }),
  }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => from(),
    rpc: async () => ({ data: [{ event_id: "e1", attendees: 2 }], error: null }),
  },
}));
// La función está oculta en la web, pero se sigue probando para cuando se reactive.
vi.mock("@/lib/features", () => ({ EVENT_REGISTRATION_ENABLED: true }));
vi.mock("@/components/layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("inscripciones a eventos", () => {
  it("usa solo el total de inscritos para marcar el evento completo", async () => {
    await i18n.changeLanguage("es");
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <Events />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/2 \/ 2/)).toBeTruthy();
    expect(screen.getByRole("button", { name: i18n.t("events.full") })).toHaveProperty("disabled", true);
  });
});
