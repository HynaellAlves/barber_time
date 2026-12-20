import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { apiFetch } from "./apiFetch";

describe("apiFetch", () => {
  const originalLocation = window.location;
  const replaceMock = vi.fn();

  beforeEach(() => {
    replaceMock.mockClear();
    Object.defineProperty(window, "location", {
      value: { ...originalLocation, replace: replaceMock },
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      writable: true,
    });
    vi.restoreAllMocks();
  });

  it("repassa a resposta normalmente quando nao e 401", async () => {
    const res = new Response(null, { status: 200 });
    vi.spyOn(global, "fetch").mockResolvedValue(res);

    const resultado = await apiFetch("/api/barbershops");

    expect(resultado.status).toBe(200);
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("redireciona para /login quando a resposta e 401", async () => {
    const res = new Response(null, { status: 401 });
    vi.spyOn(global, "fetch").mockResolvedValue(res);

    const resultado = await apiFetch("/api/barbershops");

    expect(resultado.status).toBe(401);
    expect(replaceMock).toHaveBeenCalledWith("/login");
  });
});
