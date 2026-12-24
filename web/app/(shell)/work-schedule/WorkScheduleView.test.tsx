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
  startTime: "1970-01-01T09:00:00.000Z",
  endTime: "1970-01-01T18:00:00.000Z",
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
  it("mostra o intervalo atual e envia a mudança no PATCH", async () => {
    const user = userEvent.setup();
    const { default: WorkScheduleView } = await import("./WorkScheduleView");
    render(<WorkScheduleView barbers={[]} />);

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
  });
});
