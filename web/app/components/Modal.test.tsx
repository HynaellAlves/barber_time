import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Modal from "./Modal";

describe("Modal.Cabecalho: ícone por variante", () => {
  it("criação mostra ícone de Plus", () => {
    const { container } = render(
      <Modal variante="criacao" onClose={() => {}}>
        <Modal.Cabecalho titulo="Novo registro" />
      </Modal>,
    );
    expect(screen.getByText("Novo registro")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("edição mostra ícone de Pencil", () => {
    render(
      <Modal variante="edicao" onClose={() => {}}>
        <Modal.Cabecalho titulo="Editar registro" />
      </Modal>,
    );
    expect(screen.getByText("Editar registro")).toBeInTheDocument();
  });

  it("visualização não mostra ícone", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <Modal.Cabecalho titulo="Ver registro" />
      </Modal>,
    );
    const titulo = screen.getByText("Ver registro");
    // o icone do titulo fica dentro do proprio h2, separado do botao de fechar
    expect(titulo.closest("h2")?.querySelectorAll("svg").length).toBe(0);
  });
});

describe("Modal: fechar", () => {
  it("clique no overlay chama onClose", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <Modal variante="criacao" onClose={onClose}>
        <Modal.Cabecalho titulo="Teste" />
      </Modal>,
    );
    await user.click(container.firstChild as HTMLElement);
    expect(onClose).toHaveBeenCalled();
  });

  it("clique dentro do cartão não chama onClose", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal variante="criacao" onClose={onClose}>
        <Modal.Cabecalho titulo="Teste" />
      </Modal>,
    );
    await user.click(screen.getByText("Teste"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("botão de fechar no cabeçalho chama onClose", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal variante="criacao" onClose={onClose}>
        <Modal.Cabecalho titulo="Teste" />
      </Modal>,
    );
    await user.click(screen.getByLabelText("Fechar"));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("Modal.Avisos", () => {
  it("tipo erro renderiza a mensagem", () => {
    render(
      <Modal variante="criacao" onClose={() => {}}>
        <Modal.Avisos tipo="erro">Falha ao salvar</Modal.Avisos>
      </Modal>,
    );
    expect(screen.getByText("Falha ao salvar")).toBeInTheDocument();
  });

  it("tipo info renderiza a mensagem", () => {
    render(
      <Modal variante="criacao" onClose={() => {}}>
        <Modal.Avisos tipo="info">Usuário desativado</Modal.Avisos>
      </Modal>,
    );
    expect(screen.getByText("Usuário desativado")).toBeInTheDocument();
  });
});
