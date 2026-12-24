import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("./LoginForm", () => ({
  default: () => <div data-testid="login-form" />,
}));

vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: () => ({ className: "bricolage-mock" }),
}));

const { cookies } = await import("next/headers");
const { redirect } = await import("next/navigation");

function mockCookie(token: string | undefined) {
  vi.mocked(cookies).mockResolvedValue({
    get: (name: string) => (name === "token" && token ? { value: token } : undefined),
  } as never);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.local");
  vi.resetModules();
  vi.mocked(redirect).mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("LoginGate", () => {
  it("sem cookie token: renderiza o formulario, sem disparar fetch", async () => {
    mockCookie(undefined);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    const elemento = await LoginGate();
    render(elemento);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });

  it("cookie valido com home.admin: redireciona para /admin", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ permissions: ["home.admin", "home.barber"] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    await expect(LoginGate()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/admin");
  });

  it("cookie valido com home.barber (sem home.admin): redireciona para /barber", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ permissions: ["home.barber"] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    await expect(LoginGate()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/barber");
  });

  it("cookie valido sem home.admin nem home.barber: redireciona para /admin", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ permissions: ["users.read"] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    await expect(LoginGate()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/admin");
  });

  it("cookie com /auth/me 401: renderiza o formulario, sem redirect", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    const elemento = await LoginGate();
    render(elemento);

    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });

  it("cookie com erro de rede no fetch: renderiza o formulario, sem quebrar", async () => {
    mockCookie("token-123");
    const fetchMock = vi.fn().mockRejectedValue(new Error("falha de rede"));
    vi.stubGlobal("fetch", fetchMock);

    const { LoginGate } = await import("./page");
    const elemento = await LoginGate();
    render(elemento);

    expect(redirect).not.toHaveBeenCalled();
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });
});
