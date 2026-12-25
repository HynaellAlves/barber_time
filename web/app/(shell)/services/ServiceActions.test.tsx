import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const meMock = vi.fn();
const apiFetchMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("@/app/(shell)/contexts/MeContext", () => ({
  useMe: () => meMock(),
}));

vi.mock("@/app/components/ToastProvider", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

const SERVICE_ATIVO = {
  id: "svc-1",
  barbershopId: "barb-1",
  name: "Corte",
  durationMinutes: 30,
  price: "50.00",
  deactivatedAt: null,
};

const SERVICE_DESATIVADO = { ...SERVICE_ATIVO, deactivatedAt: "2026-01-01T00:00:00.000Z" };

beforeEach(() => {
  apiFetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function renderButtons(service: typeof SERVICE_ATIVO | typeof SERVICE_DESATIVADO = SERVICE_ATIVO) {
  const { ServiceActionButtons } = await import("./ServiceActions");
  render(
    <ServiceActionButtons service={service} onEdit={vi.fn()} onClose={vi.fn()} />,
  );
}

describe("ServiceActionButtons", () => {
  it("não mostra nenhum botão sem permissões de editar/excluir", async () => {
    meMock.mockReturnValue({ permissions: [] });

    await renderButtons();

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("botão 'Excluir permanentemente' aparece só com services.deleteall/deleteown", async () => {
    meMock.mockReturnValue({ permissions: ["services.deleteown"] });
    await renderButtons();

    expect(screen.getByRole("button", { name: /Excluir permanentemente/ })).toBeInTheDocument();
  });

  it("botão de exclusão aparece tanto para serviço ativo quanto desativado", async () => {
    meMock.mockReturnValue({ permissions: ["services.deleteall"] });
    await renderButtons(SERVICE_DESATIVADO);

    expect(screen.getByRole("button", { name: /Excluir permanentemente/ })).toBeInTheDocument();
  });

  it("abre o ConfirmModal e chama DELETE /api/services/:id ao confirmar", async () => {
    meMock.mockReturnValue({ permissions: ["services.deleteall"] });
    const user = userEvent.setup();
    await renderButtons();

    await user.click(screen.getByRole("button", { name: /Excluir permanentemente/ }));
    expect(screen.getByText(/Excluir "Corte" para sempre/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(apiFetchMock).toHaveBeenCalledWith("/api/services/svc-1", { method: "DELETE" });
  });

  it("deactivate chama PATCH /api/services/:id/status com active: false", async () => {
    meMock.mockReturnValue({ permissions: ["services.editown"] });
    const user = userEvent.setup();
    await renderButtons();

    await user.click(screen.getByRole("button", { name: "Desativar" }));
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(apiFetchMock).toHaveBeenCalledWith(
      "/api/services/svc-1/status",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ active: false }),
      }),
    );
  });

  it("reactivate chama PATCH /api/services/:id/status com active: true", async () => {
    meMock.mockReturnValue({ permissions: ["services.editown"] });
    const user = userEvent.setup();
    await renderButtons(SERVICE_DESATIVADO);

    await user.click(screen.getByRole("button", { name: "Reativar" }));

    expect(apiFetchMock).toHaveBeenCalledWith(
      "/api/services/svc-1/status",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ active: true }),
      }),
    );
  });
});
