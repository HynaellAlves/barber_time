import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const apiFetchMock = vi.fn();
const toastMock = vi.fn();
const globalFetchMock = vi.fn();

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

vi.mock("@/app/components/ToastProvider", () => ({
  useToast: () => ({ toast: toastMock }),
}));

afterEach(() => {
  vi.restoreAllMocks();
  apiFetchMock.mockReset();
  toastMock.mockReset();
  globalFetchMock.mockReset();
});

const appointment = {
  id: "appt-1",
  barbershopId: "barbershop-1",
  barberId: "barber-1",
  startAt: "2026-12-21T10:00:00.000Z",
  endAt: "2026-12-21T10:50:00.000Z",
  clientName: "Cliente Teste",
  clientPhone: "11999999999",
  clientEmail: "cliente@teste.com",
};

describe("AppointmentDetailModal", () => {
  it("abre em modo de exibicao e so fecha ao salvar sem mudancas", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const onRequestDelete = vi.fn();
    const { default: AppointmentDetailModal } = await import("./AppointmentDetailModal");

    render(
      <AppointmentDetailModal
        appointment={appointment}
        canEdit
        canDelete
        onClose={onClose}
        onSaved={onSaved}
        onRequestDelete={onRequestDelete}
      />,
    );

    expect(screen.getByText("Cliente Teste")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiFetchMock).not.toHaveBeenCalled();
  });

  it("pede confirmacao de exclusao ao clicar em Excluir", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    const onRequestDelete = vi.fn();
    const { default: AppointmentDetailModal } = await import("./AppointmentDetailModal");

    render(
      <AppointmentDetailModal
        appointment={appointment}
        canEdit
        canDelete
        onClose={onClose}
        onSaved={onSaved}
        onRequestDelete={onRequestDelete}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onRequestDelete).toHaveBeenCalled();
  });

  it("ao mudar so o nome, envia so clientName no payload", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    apiFetchMock.mockResolvedValue({ ok: true, json: async () => ({ id: "appt-1" }) });

    const { default: AppointmentDetailModal } = await import("./AppointmentDetailModal");
    render(
      <AppointmentDetailModal
        appointment={appointment}
        canEdit
        canDelete
        onClose={onClose}
        onSaved={onSaved}
        onRequestDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Novo Nome" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    const [, options] = apiFetchMock.mock.calls[0];
    expect(JSON.parse(options.body)).toEqual({ clientName: "Novo Nome" });
  });

  it("ao reagendar, busca horarios disponiveis e envia o slot escolhido", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    apiFetchMock.mockResolvedValue({ ok: true, json: async () => ({ id: "appt-1" }) });
    globalFetchMock.mockResolvedValue({
      json: async () => [
        { startAt: "2026-12-22T11:00:00.000Z", endAt: "2026-12-22T11:50:00.000Z" },
      ],
    });
    vi.stubGlobal("fetch", globalFetchMock);

    const { default: AppointmentDetailModal } = await import("./AppointmentDetailModal");
    render(
      <AppointmentDetailModal
        appointment={appointment}
        canEdit
        canDelete
        onClose={onClose}
        onSaved={onSaved}
        onRequestDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "2026-12-22" } });
    fireEvent.click(screen.getByRole("button", { name: "Ver horários" }));

    const slotButton = await screen.findByText("11:00");
    fireEvent.click(slotButton);

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    const [url, options] = apiFetchMock.mock.calls[0];
    expect(url).toBe("/api/appointments/appt-1");
    expect(options.method).toBe("PATCH");
    const payload = JSON.parse(options.body);
    expect(payload.startAt).toBe("2026-12-22T11:00:00.000Z");
    expect(payload.endAt).toBe("2026-12-22T11:50:00.000Z");

    const [fetchUrl] = globalFetchMock.mock.calls[0];
    expect(fetchUrl).toContain(
      "/api/public-booking/barbershops/barbershop-1/barbers/barber-1/availability",
    );
    expect(fetchUrl).toContain("excludeAppointmentId=appt-1");
    expect(fetchUrl).toContain("durationMinutes=50");
  });
});
