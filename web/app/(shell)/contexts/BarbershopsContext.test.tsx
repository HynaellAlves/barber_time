import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MeProvider, type Me } from "./MeContext";
import { BarbershopsProvider, useBarbershops, type BarbershopsData } from "./BarbershopsContext";

const comPermissao: Me = {
  nome: "Ana Souza",
  email: "ana@exemplo.com",
  permissions: ["barbershops.read"],
};

const semPermissao: Me = {
  nome: "Carlos Dias",
  email: "carlos@exemplo.com",
  permissions: [],
};

const dadosIniciais: BarbershopsData = {
  totalBarbearias: 1,
  barbearias: [{ id: "1", nome: "Barbearia Central" }],
};

function Leitor() {
  const { barbeariasDados } = useBarbershops();
  return <span>{barbeariasDados ? barbeariasDados.totalBarbearias : "sem dados"}</span>;
}

function renderComContexto({
  me,
  atualizadoEmMe = new Date().toISOString(),
  barbeariasDados = null,
  atualizadoEmBarbearias = null,
}: {
  me: Me;
  atualizadoEmMe?: string | null;
  barbeariasDados?: BarbershopsData | null;
  atualizadoEmBarbearias?: string | null;
}) {
  return render(
    <MeProvider me={me} atualizadoEm={atualizadoEmMe}>
      <BarbershopsProvider barbeariasDados={barbeariasDados} atualizadoEm={atualizadoEmBarbearias}>
        <Leitor />
      </BarbershopsProvider>
    </MeProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useBarbershops / BarbershopsProvider", () => {
  it("expoe null e nao busca quando o user nao tem a permission", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({
      me: semPermissao,
      barbeariasDados: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("sem dados")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbershops");
  });

  it("com permission e cache valido, nao busca barbearias", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({
      me: comPermissao,
      barbeariasDados: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("1")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbershops");
  });

  it("com permission e cache expirado, busca e atualiza barbeariasDados", async () => {
    const barbeariasApi = [
      { id: "1", nome: "Barbearia Central" },
      { id: "2", nome: "Barbearia Norte" },
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => barbeariasApi,
    });
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({ me: comPermissao, barbeariasDados: null, atualizadoEmBarbearias: null });

    await waitFor(() => expect(screen.getByText("2")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/barbershops");
  });

  it("passa a buscar apos o user ganhar a permission entre renders", async () => {
    const barbeariasApi = [{ id: "1", nome: "Barbearia Central" }];
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/barbershops") {
        return Promise.resolve({ ok: true, json: async () => barbeariasApi });
      }
      return Promise.resolve({ ok: false });
    });
    vi.stubGlobal("fetch", fetchMock);

    function Wrapper({ me }: { me: Me }) {
      return (
        <MeProvider me={me} atualizadoEm={new Date().toISOString()}>
          <BarbershopsProvider barbeariasDados={null} atualizadoEm={null}>
            <Leitor />
          </BarbershopsProvider>
        </MeProvider>
      );
    }

    const { rerender } = render(<Wrapper me={semPermissao} />);

    expect(screen.getByText("sem dados")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbershops");

    rerender(<Wrapper me={comPermissao} />);

    await waitFor(() => expect(screen.getByText("1")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/barbershops");
  });
});
