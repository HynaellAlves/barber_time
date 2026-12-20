import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { createCachedContext } from "./createCachedContext";

type Dado = { value: string };

function criarFixture(buscar: () => Promise<Dado | null>) {
  const { Provider, useContextoComCache } = createCachedContext<Dado>({ buscar });

  function Leitor() {
    const { dados, invalidar } = useContextoComCache();
    return (
      <div>
        <span>{dados ? dados.value : "sem dados"}</span>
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

describe("createCachedContext: invalidacao cross-tab", () => {
  it("invalidar() grava em localStorage e dispara refetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ value: "novo" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ value: "inicial" }} atualizadoEm={new Date().toISOString()}>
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
    const fetchMock = vi.fn().mockResolvedValue({ value: "atualizado" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ value: "inicial" }} atualizadoEm={new Date().toISOString()}>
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

  it("evento storage de outra key nao interfere", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ value: "nao deveria aparecer" });
    const { Provider, Leitor } = criarFixture(fetchMock);

    render(
      <Provider dados={{ value: "inicial" }} atualizadoEm={new Date().toISOString()}>
        <Leitor />
      </Provider>,
    );

    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "outra-key", newValue: "x" }));
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText("inicial")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
