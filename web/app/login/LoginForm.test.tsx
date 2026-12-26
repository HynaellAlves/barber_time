import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

import LoginForm from "./LoginForm";

beforeEach(() => {
  replaceMock.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function preencherEEnviar(email: string, senha: string) {
  await userEvent.type(screen.getByLabelText("E-mail"), email);
  await userEvent.type(screen.getByLabelText("Senha"), senha);
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("LoginForm", () => {
  it("login com sucesso e permissao home.admin: redireciona para /admin", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: ["home.admin"] }) });
    vi.stubGlobal("fetch", fetchMock);

    render(<LoginForm />);
    await preencherEEnviar("admin@teste.com", "senha123");

    expect(replaceMock).toHaveBeenCalledWith("/admin");
  });

  it("login com sucesso e permissao home.barber: redireciona para /barber", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: ["home.barber"] }) });
    vi.stubGlobal("fetch", fetchMock);

    render(<LoginForm />);
    await preencherEEnviar("barbeiro@teste.com", "senha123");

    expect(replaceMock).toHaveBeenCalledWith("/barber");
  });

  it("erro retornado pela API: mostra mensagem de erro e nao navega", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: "Credenciais invalidas." }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<LoginForm />);
    await preencherEEnviar("usuario@teste.com", "senhaerrada");

    expect(await screen.findByText("Credenciais invalidas.")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("falha de rede: mostra mensagem de erro generica e nao navega", async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("falha de rede"));
    vi.stubGlobal("fetch", fetchMock);

    render(<LoginForm />);
    await preencherEEnviar("usuario@teste.com", "senha123");

    expect(await screen.findByText("Erro ao fazer login.")).toBeInTheDocument();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("toggle de mostrar/ocultar senha funciona", async () => {
    vi.stubGlobal("fetch", vi.fn());
    render(<LoginForm />);

    const campoSenha = screen.getByLabelText("Senha") as HTMLInputElement;
    expect(campoSenha.type).toBe("password");

    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(campoSenha.type).toBe("text");
  });
});
