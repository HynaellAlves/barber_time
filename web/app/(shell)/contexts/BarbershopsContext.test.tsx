import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MeProvider, type Me } from "./MeContext";
import { BarbershopsProvider, useBarbershops, type BarbershopsData } from "./BarbershopsContext";

const comPermissao: Me = {
  name: "Ana Souza",
  email: "ana@exemplo.com",
  permissions: ["barbershops.read"],
  barbershopLinks: [],
};

const semPermissao: Me = {
  name: "Carlos Dias",
  email: "carlos@exemplo.com",
  permissions: [],
  barbershopLinks: [],
};

const dadosIniciais: BarbershopsData = {
  totalBarbershops: 1,
  barbershops: [{ id: "1", name: "Barbearia Central" }],
};

function Leitor() {
  const { barbershopsData } = useBarbershops();
  return <span>{barbershopsData ? barbershopsData.totalBarbershops : "sem dados"}</span>;
}

function renderComContexto({
  me,
  atualizadoEmMe = new Date().toISOString(),
  barbershopsData = null,
  atualizadoEmBarbearias = null,
}: {
  me: Me;
  atualizadoEmMe?: string | null;
  barbershopsData?: BarbershopsData | null;
  atualizadoEmBarbearias?: string | null;
}) {
  return render(
    <MeProvider me={me} updatedAt={atualizadoEmMe}>
      <BarbershopsProvider barbershopsData={barbershopsData} updatedAt={atualizadoEmBarbearias}>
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
      barbershopsData: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("sem dados")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbershops");
  });

  it("com permission e cache valido, nao busca barbershops", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({
      me: comPermissao,
      barbershopsData: dadosIniciais,
      atualizadoEmBarbearias: new Date().toISOString(),
    });

    expect(screen.getByText("1")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalledWith("/api/barbershops");
  });

  it("com permission e cache expirado, busca e atualiza barbershopsData", async () => {
    const barbershopsApi = [
      { id: "1", name: "Barbearia Central" },
      { id: "2", name: "Barbearia Norte" },
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => barbershopsApi,
    });
    vi.stubGlobal("fetch", fetchMock);

    renderComContexto({ me: comPermissao, barbershopsData: null, atualizadoEmBarbearias: null });

    await waitFor(() => expect(screen.getByText("2")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/barbershops");
  });

  it("passa a buscar apos o user ganhar a permission entre renders", async () => {
    const barbershopsApi = [{ id: "1", name: "Barbearia Central" }];
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/barbershops") {
        return Promise.resolve({ ok: true, json: async () => barbershopsApi });
      }
      return Promise.resolve({ ok: false });
    });
    vi.stubGlobal("fetch", fetchMock);

    function Wrapper({ me }: { me: Me }) {
      return (
        <MeProvider me={me} updatedAt={new Date().toISOString()}>
          <BarbershopsProvider barbershopsData={null} updatedAt={null}>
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
