import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConsultaForm from "./ConsultaForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ bfcacheId: "teste" }),
}));

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function consultar(codigo: string) {
  await userEvent.type(screen.getByLabelText("Código de localização"), codigo);
  await userEvent.click(screen.getByRole("button", { name: "Consultar" }));
}

const RESULTADO_FIXTURE = {
  startAt: "2026-12-30T10:00:00.000Z",
  endAt: "2026-12-30T10:30:00.000Z",
  barbershop: { name: "Barbearia Teste" },
  barber: { name: "João" },
  services: [
    { price: "30.00", service: { name: "Barba" } },
    { price: "50.00", service: { name: "Cabelo" } },
  ],
};

describe("ConsultaForm", () => {
  it("consulta com codigo valido: mostra barbearia, barbeiro, servicos e total", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => RESULTADO_FIXTURE,
    } as Response);

    render(<ConsultaForm />);
    await consultar("AB12CD");

    expect(await screen.findByText("Barbearia Teste")).toBeInTheDocument();
    expect(screen.getByText("João")).toBeInTheDocument();
    expect(screen.getByText("Barba")).toBeInTheDocument();
    expect(screen.getByText("Cabelo")).toBeInTheDocument();
    expect(screen.getByText("R$ 80,00")).toBeInTheDocument();
  });

  it("mostra o horario em UTC, sem conversao para o fuso do navegador", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => RESULTADO_FIXTURE,
    } as Response);

    render(<ConsultaForm />);
    await consultar("AB12CD");

    expect(await screen.findByText(/30\/12\/2026, 10:00 às 10:30/)).toBeInTheDocument();
  });

  it("codigo inexistente (corpo null): mostra erro, nao mostra resultado", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => null,
    } as Response);

    render(<ConsultaForm />);
    await consultar("NAOEXISTE");

    expect(await screen.findByText("Código não encontrado. Confira e tente novamente.")).toBeInTheDocument();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
  });

  it("falha de rede: mostra mensagem de erro generica", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("falha de rede"));

    render(<ConsultaForm />);
    await consultar("AB12CD");

    expect(await screen.findByText("Erro ao consultar. Tente novamente.")).toBeInTheDocument();
  });

  it("Nova consulta volta para o formulario", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => RESULTADO_FIXTURE,
    } as Response);

    render(<ConsultaForm />);
    await consultar("AB12CD");

    await screen.findByText("Barbearia Teste");
    await userEvent.click(screen.getByRole("button", { name: "Nova consulta" }));

    expect(screen.getByLabelText("Código de localização")).toBeInTheDocument();
    expect(screen.queryByText("Barbearia Teste")).not.toBeInTheDocument();
  });

  it("tem link para voltar para a pagina inicial", () => {
    render(<ConsultaForm />);

    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
