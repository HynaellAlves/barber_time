import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

const meProviderSpy = vi.fn();
const barbeariasProviderSpy = vi.fn();

vi.mock("@/app/(shell)/contexts/MeContext", () => ({
  MeProvider: (props: { me: unknown; atualizadoEm: string | null; children: React.ReactNode }) => {
    meProviderSpy(props);
    return props.children;
  },
}));

vi.mock("@/app/(shell)/contexts/BarbershopsContext", () => ({
  BarbershopsProvider: (props: {
    barbeariasDados: unknown;
    atualizadoEm: string | null;
    children: React.ReactNode;
  }) => {
    barbeariasProviderSpy(props);
    return props.children;
  },
}));

vi.mock("./ShellChrome", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div data-testid="shell">{children}</div>,
}));

const { cookies } = await import("next/headers");
const { redirect } = await import("next/navigation");

function mockCookie(token: string | undefined) {
  vi.mocked(cookies).mockResolvedValue({
    get: (nome: string) => (nome === "token" && token ? { value: token } : undefined),
  } as never);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.local");
  vi.resetModules();
  meProviderSpy.mockClear();
  barbeariasProviderSpy.mockClear();
  vi.mocked(redirect).mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("AuthGate", () => {
  it("redireciona para /login sem cookie token, sem disparar fetch", async () => {
    mockCookie(undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    await expect(AuthGate({ children: <div /> })).rejects.toThrow("NEXT_REDIRECT");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("redireciona para /login quando /auth/me retorna 401", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockResolvedValue({ status: 401, ok: false });
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    await expect(AuthGate({ children: <div /> })).rejects.toThrow("NEXT_REDIRECT");
  });

  it("redireciona para /login quando /auth/me falha por erro de rede", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockRejectedValue(new Error("falha de rede"));
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    await expect(AuthGate({ children: <div /> })).rejects.toThrow("NEXT_REDIRECT");
  });

  it("sem permission barbershops.read: MeProvider recebe dados, BarbershopsProvider recebe null, so 1 fetch", async () => {
    mockCookie("token-123");
    const meFixture = { nome: "Ana", email: "ana@exemplo.com", permissions: ["users.read"] };
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => meFixture,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    const elemento = await AuthGate({ children: <div /> });
    render(elemento);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(meProviderSpy).toHaveBeenCalledWith(
      expect.objectContaining({ me: meFixture, atualizadoEm: expect.any(String) }),
    );
    expect(barbeariasProviderSpy).toHaveBeenCalledWith(
      expect.objectContaining({ barbeariasDados: null, atualizadoEm: null }),
    );
  });

  it("com permission barbershops.read: ambos providers recebem dados, 2 fetches", async () => {
    mockCookie("token-123");
    const meFixture = { nome: "Ana", email: "ana@exemplo.com", permissions: ["barbershops.read"] };
    const barbeariasFixture = [{ id: "1", nome: "Barbearia A" }];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => meFixture })
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => barbeariasFixture });
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    const elemento = await AuthGate({ children: <div /> });
    render(elemento);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(1, "http://api.local/auth/me", expect.anything());
    expect(fetchMock).toHaveBeenNthCalledWith(2, "http://api.local/barbershops", expect.anything());
    expect(meProviderSpy).toHaveBeenCalledWith(
      expect.objectContaining({ me: meFixture, atualizadoEm: expect.any(String) }),
    );
    expect(barbeariasProviderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        barbeariasDados: { totalBarbearias: 1, barbearias: barbeariasFixture },
        atualizadoEm: expect.any(String),
      }),
    );
  });

  it("com permission, mas /barbearias falha: BarbershopsProvider recebe null sem quebrar o render", async () => {
    mockCookie("token-123");
    const meFixture = { nome: "Ana", email: "ana@exemplo.com", permissions: ["barbershops.read"] };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => meFixture })
      .mockRejectedValueOnce(new Error("falha de rede"));
    vi.stubGlobal("fetch", fetchMock);

    const { AuthGate } = await import("./AuthGate");
    const elemento = await AuthGate({ children: <div /> });
    render(elemento);

    expect(barbeariasProviderSpy).toHaveBeenCalledWith(
      expect.objectContaining({ barbeariasDados: null, atualizadoEm: null }),
    );
  });
});
