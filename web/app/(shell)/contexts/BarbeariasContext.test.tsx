import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MeProvider, type Me } from "./MeContext";
import { BarbeariasProvider, useBarbearias, type BarbeariasDados } from "./BarbeariasContext";

const comPermissao: Me = {
  nome: "Ana Souza",
  email: "ana@exemplo.com",
  permissoes: ["barbearias.ler"],
};

const semPermissao: Me = {
  nome: "Carlos Dias",
  email: "carlos@exemplo.com",
  permissoes: [],
};

const dadosIniciais: BarbeariasDados = {
  totalBarbearias: 1,
  barbearias: [{ id: "1", nome: "Barbearia Central" }],
};

function Leitor() {
  const { barbeariasDados } = useBarbearias();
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
  barbeariasDados?: BarbeariasDados | null;
  atualizadoEmBarbearias?: string | null;
}) {
  return render(
    <MeProvider me={me} atualizadoEm={atualizadoEmMe}>
      <BarbeariasProvider barbeariasDados={barbeariasDados} atualizadoEm={atualizadoEmBarbearias}>
        <Leitor />
      </BarbeariasProvider>
    </MeProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useBarbearias / BarbeariasProvider", () => {
  it("expoe null e nao busca quando o usuario nao tem a permissao", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({
      me: semPermissao,
      barbeariasDados: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("sem dados")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbearias");
  });

  it("com permissao e cache valido, nao busca barbearias", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({
      me: comPermissao,
      barbeariasDados: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("1")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbearias");
  });

  it("com permissao e cache expirado, busca e atualiza barbeariasDados", async () => {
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
    expect(fetchMock).toHaveBeenCalledWith("/api/barbearias");
  });

  it("passa a buscar apos o usuario ganhar a permissao entre renders", async () => {
    const barbeariasApi = [{ id: "1", nome: "Barbearia Central" }];
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/barbearias") {
        return Promise.resolve({ ok: true, json: async () => barbeariasApi });
      }
      return Promise.resolve({ ok: false });
    });
    vi.stubGlobal("fetch", fetchMock);

    function Wrapper({ me }: { me: Me }) {
      return (
        <MeProvider me={me} atualizadoEm={new Date().toISOString()}>
          <BarbeariasProvider barbeariasDados={null} atualizadoEm={null}>
            <Leitor />
          </BarbeariasProvider>
        </MeProvider>
      );
    }

    const { rerender } = render(<Wrapper me={semPermissao} />);

    expect(screen.getByText("sem dados")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbearias");

    rerender(<Wrapper me={comPermissao} />);

    await waitFor(() => expect(screen.getByText("1")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/barbearias");
  });
});
