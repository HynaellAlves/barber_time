import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const apiFetchMock = vi.fn();
const meMock = vi.fn();

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

vi.mock("@/app/(shell)/contexts/MeContext", () => ({
  useMe: () => meMock(),
}));

vi.mock("@/app/components/ToastProvider", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-12-25T12:00:00.000Z"));
  meMock.mockReturnValue({ permissions: [] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function hojeISO(hora: string): string {
  return `2026-12-25T${hora}:00.000Z`;
}

function clickOnTodayCell(container: HTMLElement) {
  const todayButton = container.querySelector(".rbc-now .rbc-button-link");
  expect(todayButton).not.toBeNull();
  fireEvent.click(todayButton as Element);
}

describe("ScheduleView", () => {
  it("mostra o horario em UTC, sem conversao para o fuso do navegador", async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "a1",
          startAt: hojeISO("07:00"),
          endAt: hojeISO("07:30"),
          clientName: "Hynaell Alves",
          clientPhone: "11999999999",
        },
      ],
    });

    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());
    clickOnTodayCell(container);

    expect(await screen.findByText("Hynaell Alves")).toBeInTheDocument();
    expect(screen.getByText("(11) 99999-9999")).toBeInTheDocument();
    expect(screen.getByText("07:00")).toBeInTheDocument();
  }, 10000);

  it("agrupa agendamento de madrugada no dia certo, usando a data em UTC", async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "a1",
          startAt: hojeISO("00:30"),
          endAt: hojeISO("01:00"),
          clientName: "Hynaell Alves",
          clientPhone: "11999999999",
        },
      ],
    });

    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());
    clickOnTodayCell(container);

    expect(await screen.findByText("00:30")).toBeInTheDocument();
  }, 10000);

  it("alterna para a view de tabela e mostra a lista cronologica", async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "a1",
          lookupCode: "AB12CD",
          startAt: hojeISO("07:00"),
          endAt: hojeISO("07:30"),
          clientName: "Hynaell Alves",
          clientPhone: "11999999999",
        },
      ],
    });

    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());

    fireEvent.click(screen.getByLabelText("Tabela"));

    expect(await screen.findByText("Hynaell Alves")).toBeInTheDocument();
    expect(screen.getByText("(11) 99999-9999")).toBeInTheDocument();
    expect(screen.getByText("AB12CD")).toBeInTheDocument();
    expect(screen.getByText("07:00 – 07:30")).toBeInTheDocument();
  }, 10000);

  it("volta para o calendario ao clicar em Calendario depois de Tabela", async () => {
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "a1",
          startAt: hojeISO("07:00"),
          endAt: hojeISO("07:30"),
          clientName: "Hynaell Alves",
          clientPhone: "11999999999",
        },
      ],
    });

    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());

    fireEvent.click(screen.getByLabelText("Tabela"));
    expect(container.querySelector(".schedule-calendar")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Calendário"));
    expect(container.querySelector(".schedule-calendar")).toBeInTheDocument();
  }, 10000);

  it("não mostra botão de excluir na tabela sem permissão", async () => {
    meMock.mockReturnValue({ permissions: [] });
    apiFetchMock.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: "a1",
          startAt: hojeISO("07:00"),
          endAt: hojeISO("07:30"),
          clientName: "Hynaell Alves",
          clientPhone: "11999999999",
        },
      ],
    });

    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());
    fireEvent.click(screen.getByLabelText("Tabela"));

    await screen.findByText("Hynaell Alves");
    expect(screen.queryByLabelText("Excluir agendamento")).not.toBeInTheDocument();
  }, 10000);

  it("mostra botão de excluir na tabela com appointments.deleteall e confirma a exclusão", async () => {
    meMock.mockReturnValue({ permissions: ["appointments.deleteall"] });
    apiFetchMock.mockImplementation((url: string) => {
      if (url === "/api/appointments") {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: "a1",
              startAt: hojeISO("07:00"),
              endAt: hojeISO("07:30"),
              clientName: "Hynaell Alves",
              clientPhone: "11999999999",
            },
          ],
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ id: "a1" }) });
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());
    fireEvent.click(screen.getByLabelText("Tabela"));
    await user.click(await screen.findByText("Hynaell Alves"));
    await user.click(screen.getByRole("button", { name: "Excluir" }));
    expect(screen.getByText(/Excluir este agendamento permanentemente/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(apiFetchMock).toHaveBeenCalledWith("/api/appointments/a1", { method: "DELETE" });
    await waitFor(() => expect(screen.queryByText("Hynaell Alves")).not.toBeInTheDocument());
  }, 10000);

  it("exclusão do último agendamento do dia, feita pelo modal do dia, fecha o modal", async () => {
    meMock.mockReturnValue({ permissions: ["appointments.deleteown"] });
    apiFetchMock.mockImplementation((url: string) => {
      if (url === "/api/appointments") {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              id: "a1",
              startAt: hojeISO("07:00"),
              endAt: hojeISO("07:30"),
              clientName: "Hynaell Alves",
              clientPhone: "11999999999",
            },
          ],
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({ id: "a1" }) });
    });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { default: ScheduleView } = await import("./ScheduleView");
    const { container } = render(<ScheduleView />);

    await waitFor(() => expect(container.querySelector(".rbc-now")).not.toBeNull());
    clickOnTodayCell(container);

    await user.click(await screen.findByText("Hynaell Alves"));
    await user.click(screen.getByRole("button", { name: "Excluir" }));
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(screen.queryByText("Nenhum agendamento neste dia.")).not.toBeInTheDocument(),
    );
    expect(screen.queryByText("Hynaell Alves")).not.toBeInTheDocument();
  }, 10000);
});
