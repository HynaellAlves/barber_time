import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MeProvider, useMe, type Me } from "./MeContext";

const meInicial: Me = {
  name: "Ana Souza",
  email: "ana@exemplo.com",
  permissions: ["barbershops.read"],
  barbershopLinks: [],
};

function Leitor() {
  const me = useMe();
  return <span>{me ? me.name : "sem user"}</span>;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useMe / MeProvider", () => {
  it("nao busca quando o cache ainda e valido", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MeProvider me={meInicial} updatedAt={new Date().toISOString()}>
        <Leitor />
      </MeProvider>,
    );

    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("busca em /api/auth/me quando o cache esta ausente e atualiza o value", async () => {
    const newMe: Me = { name: "Bruno Lima", email: "bruno@exemplo.com", permissions: [], barbershopLinks: [] };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => newMe,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MeProvider me={meInicial} updatedAt={null}>
        <Leitor />
      </MeProvider>,
    );

    await waitFor(() => expect(screen.getByText("Bruno Lima")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/me");
  });

  it("mantem o value anterior quando o fetch falha", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("rede indisponivel"));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MeProvider me={meInicial} updatedAt={null}>
        <Leitor />
      </MeProvider>,
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
  });

  it("retorna null e nao quebra quando usado fora do provider", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);

    render(<Leitor />);

    expect(screen.getByText("sem user")).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/auth/me"));
  });
});
