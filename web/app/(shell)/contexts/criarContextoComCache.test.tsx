import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { criarContextoComCache } from "./criarContextoComCache";

type Dado = { valor: string };

function criarFixture(buscar: () => Promise<Dado | null>) {
  const { Provider, useContextoComCache } = criarContextoComCache<Dado>({ buscar });

  function Leitor() {
    const { dados, invalidar } = useContextoComCache();
    return (
      <div>
        <span>{dados ? dados.valor : "sem dados"}</span>
        <button onClick={invalidar}>invalidar</button>
      </div>
    );
  }

  return { Provider, Leitor };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("criarContextoComCache: invalidacao cross-tab", () => {
  it("invalidar() grava em localStorage e dispara refetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ valor: "novo" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ valor: "inicial" }} atualizadoEm={new Date().toISOString()}>
        <Leitor />
      </Provider>,
    );

    expect(screen.getByText("inicial")).toBeInTheDocument();

    screen.getByText("invalidar").click();

    await waitFor(() => expect(screen.getByText("novo")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalled();
    expect(localStorage.getItem("contextoComCache:invalidado")).not.toBeNull();
  });

  it("evento storage de outra aba tambem forca refetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ valor: "atualizado" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ valor: "inicial" }} atualizadoEm={new Date().toISOString()}>
        <Leitor />
      </Provider>,
    );

    expect(screen.getByText("inicial")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "contextoComCache:invalidado", newValue: "true" }),
      );
    });

    await waitFor(() => expect(screen.getByText("atualizado")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalled();
  });

  it("evento storage de outra chave nao interfere", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ valor: "nao deveria aparecer" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ valor: "inicial" }} atualizadoEm={new Date().toISOString()}>
        <Leitor />
      </Provider>,
    );

    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "outra-chave", newValue: "x" }));
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText("inicial")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
