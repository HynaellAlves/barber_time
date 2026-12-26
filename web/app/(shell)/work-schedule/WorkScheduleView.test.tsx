import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const meMock = vi.fn();
const apiFetchMock = vi.fn();

vi.mock("@/app/(shell)/contexts/MeContext", () => ({
  useMe: () => meMock(),
}));

vi.mock("@/app/components/ToastProvider", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
}));

const SCHEDULE = {
  userId: "barbeiro-1",
  weekday: "SEG",
  startTime: "09:00:00",
  endTime: "18:00:00",
  closed: false,
  slotIntervalMinutes: 30,
};

beforeEach(() => {
  meMock.mockReturnValue({ permissions: [] });
  apiFetchMock.mockResolvedValue({
    ok: true,
    json: async () => [SCHEDULE],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("WorkScheduleView", () => {
  it("mostra o resumo do dia e permite editar via modal", async () => {
    const user = userEvent.setup();
    const { default: WorkScheduleView } = await import("./WorkScheduleView");
    render(<WorkScheduleView barbers={[]} />);

    expect(await screen.findByText("Segunda-feira")).toBeInTheDocument();
    expect(screen.getByText("09:00 – 18:00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Editar horário de Segunda-feira" }));

    const input = await screen.findByDisplayValue("30");
    await user.clear(input);
    await user.type(input, "15");

    apiFetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    expect(apiFetchMock).toHaveBeenCalledWith(
      "/api/work-schedules/barbeiro-1/SEG",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          closed: false,
          startTime: "09:00",
          endTime: "18:00",
          slotIntervalMinutes: 15,
        }),
      }),
    );

    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
  });
});
