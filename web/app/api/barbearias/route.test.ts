import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const { cookies } = await import("next/headers");

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.local");
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("GET /api/barbearias (proxy)", () => {
  it("retorna 401 sem chamar a API quando nao ha cookie token", async () => {
    vi.mocked(cookies).mockResolvedValue({ get: () => undefined } as never);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { GET } = await import("./route");
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ message: "Não autenticado." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("repassa o Authorization e o resultado da API quando ha cookie token", async () => {
    vi.mocked(cookies).mockResolvedValue({
      get: (nome: string) => (nome === "token" ? { value: "token-123" } : undefined),
    } as never);
    const barbeariasFixture = [{ id: "1", nome: "Barbearia Central" }];
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => barbeariasFixture,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { GET } = await import("./route");
    const res = await GET();
    const body = await res.json();

    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.local/barbearias",
      expect.objectContaining({
        headers: { Authorization: "Bearer token-123" },
      }),
    );
    expect(res.status).toBe(200);
    expect(body).toEqual(barbeariasFixture);
  });
});
