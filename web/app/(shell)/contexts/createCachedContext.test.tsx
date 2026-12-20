import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { createCachedContext } from "./createCachedContext";

type Item = { value: string };

function createFixture(fetch: () => Promise<Item | null>) {
  const { Provider, useCachedContext } = createCachedContext<Item>({ fetch });

  function Reader() {
    const { data, invalidate } = useCachedContext();
    return (
      <div>
        <span>{data ? data.value : "sem dados"}</span>
        <button onClick={invalidate}>invalidar</button>
      </div>
    );
  }

  return { Provider, Reader };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("createCachedContext: invalidacao cross-tab", () => {
  it("invalidate() grava em localStorage e dispara refetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ value: "novo" });
    const { Provider, Reader } = createFixture(fetchMock);

    render(
      <Provider data={{ value: "inicial" }} updatedAt={new Date().toISOString()}>
        <Reader />
      </Provider>,
    );

    expect(screen.getByText("inicial")).toBeInTheDocument();

    screen.getByText("invalidar").click();

    await waitFor(() => expect(screen.getByText("novo")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalled();
    expect(localStorage.getItem("createCachedContext:invalidated")).not.toBeNull();
  });

  it("evento storage de outra aba tambem forca refetch", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ value: "atualizado" });
    const { Provider, Reader } = createFixture(fetchMock);

    render(
      <Provider data={{ value: "inicial" }} updatedAt={new Date().toISOString()}>
        <Reader />
      </Provider>,
    );

    expect(screen.getByText("inicial")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "createCachedContext:invalidated", newValue: "true" }),
      );
    });

    await waitFor(() => expect(screen.getByText("atualizado")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalled();
  });

  it("evento storage de outra key nao interfere", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ value: "nao deveria aparecer" });
    const { Provider, Reader } = createFixture(fetchMock);

    render(
      <Provider data={{ value: "inicial" }} updatedAt={new Date().toISOString()}>
        <Reader />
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
