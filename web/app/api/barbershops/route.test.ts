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

describe("GET /api/barbershops (proxy)", () => {
  it("repassa o Authorization e o resultado da API quando ha cookie token", async () => {
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) => (name === "token" ? { value: "token-123" } : undefined),
    } as never);
    const barbershopsFixture = [{ id: "1", name: "Barbearia Central" }];
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => barbershopsFixture,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { GET } = await import("./route");
    const res = await GET();
    const body = await res.json();

    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.local/barbershops",
      expect.objectContaining({
        headers: { Authorization: "Bearer token-123" },
      }),
    );
    expect(res.status).toBe(200);
    expect(body).toEqual(barbershopsFixture);
  });
});
