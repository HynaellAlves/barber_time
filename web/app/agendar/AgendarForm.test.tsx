import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AgendarForm from "./AgendarForm";
import { ToastProvider } from "@/app/components/ToastProvider";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ bfcacheId: "teste" }),
}));

function renderForm() {
  return render(
    <ToastProvider>
      <AgendarForm />
    </ToastProvider>,
  );
}

const BARBERSHOPS = [{ id: "barb-1", name: "Barbearia Teste" }];
const BARBERS = [{ id: "barber-1", name: "João" }];
const SERVICES = [
  { id: "servico-1", name: "Corte", durationMinutes: 30, price: "30.00" },
];
const SLOTS = [
  { startAt: "2099-06-15T10:00:00.000Z", endAt: "2099-06-15T10:30:00.000Z" },
];

function mockFetchPadrao() {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);

      if (init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          json: async () => ({ lookupCode: "AB12CD" }),
        } as Response);
      }
      if (url.includes("/availability")) {
        return Promise.resolve({ ok: true, json: async () => SLOTS } as Response);
      }
      if (url.endsWith("/services")) {
        return Promise.resolve({ ok: true, json: async () => SERVICES } as Response);
      }
      if (url.endsWith("/barbers")) {
        return Promise.resolve({ ok: true, json: async () => BARBERS } as Response);
      }
      return Promise.resolve({ ok: true, json: async () => BARBERSHOPS } as Response);
    }),
  );
}

beforeEach(() => {
  mockFetchPadrao();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function fluxoCompletoAteConfirmacao() {
  renderForm();

  await userEvent.click(await screen.findByRole("button", { name: "Barbearia Teste" }));
  await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

  await userEvent.click(await screen.findByRole("button", { name: "João" }));
  await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

  await screen.findByText("Corte (30min)");
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

  const inputData = screen.getByDisplayValue("");
  await userEvent.type(inputData, "2099-06-15");
  await userEvent.click(screen.getByRole("button", { name: "Ver horários disponíveis" }));

  const botaoHorario = await screen.findByRole("button", { name: /^\d{2}:\d{2}$/ });
  await userEvent.click(botaoHorario);
  await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

  await userEvent.type(screen.getByLabelText("Nome"), "Cliente Teste");
  await userEvent.type(screen.getByLabelText("Telefone"), "11999999999");
  await userEvent.type(screen.getByLabelText("E-mail"), "cliente@teste.com");
}

describe("AgendarForm", () => {
  it("carrega barbearias ao montar", async () => {
    renderForm();
    expect(await screen.findByRole("button", { name: "Barbearia Teste" })).toBeInTheDocument();
  });

  it("mostra o overlay de carregamento em bloco enquanto busca as barbearias", async () => {
    let resolver: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolver = resolve;
          }),
      ),
    );

    renderForm();
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();

    resolver({ ok: true, json: async () => BARBERSHOPS } as Response);
    expect(await screen.findByRole("button", { name: "Barbearia Teste" })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Carregando" })).not.toBeInTheDocument();
  });

  it("botao Continuar fica desabilitado ate escolher uma barbearia", async () => {
    renderForm();
    await screen.findByRole("button", { name: "Barbearia Teste" });

    expect(screen.getByRole("button", { name: /Continuar/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Barbearia Teste" }));
    expect(screen.getByRole("button", { name: /Continuar/ })).toBeEnabled();
  });

  it("mostra o overlay de carregamento em bloco ao buscar barbeiros", async () => {
    let resolverBarbers: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/barbers")) {
          return new Promise<Response>((resolve) => {
            resolverBarbers = resolve;
          });
        }
        return Promise.resolve({ ok: true, json: async () => BARBERSHOPS } as Response);
      }),
    );

    renderForm();
    await userEvent.click(await screen.findByRole("button", { name: "Barbearia Teste" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();

    resolverBarbers({ ok: true, json: async () => BARBERS } as Response);

    expect(await screen.findByRole("button", { name: "João" })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Carregando" })).not.toBeInTheDocument();
  });

  it("mostra o overlay de carregamento em bloco ao buscar servicos", async () => {
    let resolverServices: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/services")) {
          return new Promise<Response>((resolve) => {
            resolverServices = resolve;
          });
        }
        if (url.endsWith("/barbers")) {
          return Promise.resolve({ ok: true, json: async () => BARBERS } as Response);
        }
        return Promise.resolve({ ok: true, json: async () => BARBERSHOPS } as Response);
      }),
    );

    renderForm();
    await userEvent.click(await screen.findByRole("button", { name: "Barbearia Teste" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await userEvent.click(await screen.findByRole("button", { name: "João" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();

    resolverServices({ ok: true, json: async () => SERVICES } as Response);

    expect(await screen.findByText("Corte (30min)")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Carregando" })).not.toBeInTheDocument();
  });

  it("mostra o overlay de carregamento em bloco ao buscar horarios disponiveis", async () => {
    renderForm();
    await userEvent.click(await screen.findByRole("button", { name: "Barbearia Teste" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await userEvent.click(await screen.findByRole("button", { name: "João" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await screen.findByText("Corte (30min)");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    let resolverSlots: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolverSlots = resolve;
          }),
      ),
    );

    const inputData = screen.getByDisplayValue("");
    await userEvent.type(inputData, "2099-06-15");
    await userEvent.click(screen.getByRole("button", { name: "Ver horários disponíveis" }));

    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();

    resolverSlots({ ok: true, json: async () => SLOTS } as Response);
    expect(await screen.findByRole("button", { name: /^\d{2}:\d{2}$/ })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Carregando" })).not.toBeInTheDocument();
  });

  it("mostra o horario do slot em UTC, sem conversao para o fuso do navegador", async () => {
    renderForm();
    await userEvent.click(await screen.findByRole("button", { name: "Barbearia Teste" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await userEvent.click(await screen.findByRole("button", { name: "João" }));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await screen.findByText("Corte (30min)");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    const inputData = screen.getByDisplayValue("");
    await userEvent.type(inputData, "2099-06-15");
    await userEvent.click(screen.getByRole("button", { name: "Ver horários disponíveis" }));

    expect(await screen.findByRole("button", { name: "10:00" })).toBeInTheDocument();
  });

  it("percorre o fluxo completo e confirma o agendamento", async () => {
    await fluxoCompletoAteConfirmacao();
    await userEvent.click(screen.getByRole("button", { name: /Confirmar agendamento/ }));

    expect(await screen.findByText("Agendamento confirmado!")).toBeInTheDocument();
    expect(screen.getByText("AB12CD")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ir para consulta de agendamento/ })).toHaveAttribute(
      "href",
      "/consulta",
    );
  });

  it("copia o codigo de localizacao para a area de transferencia", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    await fluxoCompletoAteConfirmacao();
    await userEvent.click(screen.getByRole("button", { name: /Confirmar agendamento/ }));
    await screen.findByText("Agendamento confirmado!");

    await userEvent.click(screen.getByRole("button", { name: "Copiar código" }));

    expect(writeText).toHaveBeenCalledWith("AB12CD");
    expect(await screen.findByText("Código copiado.")).toBeInTheDocument();
  });

  it("mostra mensagem de erro do backend quando a confirmacao falha", async () => {
    await fluxoCompletoAteConfirmacao();

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "POST") {
          return Promise.resolve({
            ok: false,
            json: async () => ({ message: "Horário indisponível." }),
          } as Response);
        }
        return Promise.resolve({ ok: true, json: async () => SLOTS } as Response);
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: /Confirmar agendamento/ }));

    expect(await screen.findByText("Horário indisponível.")).toBeInTheDocument();
  });

  it("tem link para voltar para a pagina inicial", async () => {
    renderForm();
    await screen.findByRole("button", { name: "Barbearia Teste" });

    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
