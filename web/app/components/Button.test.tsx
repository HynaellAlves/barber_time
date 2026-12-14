import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Check } from "lucide-react";
import Button from "./Button";

describe("Button", () => {
  it("renderiza o texto passado como children", () => {
    render(<Button>Salvar</Button>);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
  });

  it("chama onClick ao clicar", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("mostra o icone quando nao esta carregando", () => {
    const { container } = render(<Button icon={Check}>Salvar</Button>);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("troca para o spinner e desabilita o botao quando carregando", () => {
    render(
      <Button icon={Check} carregando>
        Salvar
      </Button>,
    );

    const botao = screen.getByRole("button");
    expect(botao).toBeDisabled();
    expect(screen.queryByText("Salvar")).not.toBeInTheDocument();
  });
});
