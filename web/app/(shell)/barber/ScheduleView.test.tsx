import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const apiFetchMock = vi.fn();

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-12-25T12:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function hojeISO(hora: string): string {
  return `2026-12-25T${hora}:00.000Z`;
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
    render(<ScheduleView />);

    const eventButton = await screen.findByText("Hynaell Alves");
    fireEvent.click(eventButton);

    expect(await screen.findByText("11999999999")).toBeInTheDocument();
    expect(screen.getByText("07:00 – 07:30")).toBeInTheDocument();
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
    render(<ScheduleView />);

    const eventButton = await screen.findByText("Hynaell Alves");
    fireEvent.click(eventButton);

    expect(await screen.findByText("00:30 – 01:00")).toBeInTheDocument();
  }, 10000);
});
