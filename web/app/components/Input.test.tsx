import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Modal from "./Modal";
import {
  InputTexto,
  InputEmail,
  InputSenha,
  InputSelect,
  InputTelefone,
  InputNumero,
  InputMoeda,
  InputCpf,
} from "./Input";

function ComEstado({
  Comp,
  label,
  onChangeFinal,
}: {
  Comp: typeof InputTelefone;
  label: string;
  onChangeFinal: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <Comp
      label={label}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChangeFinal(v);
      }}
    />
  );
}

describe("Input: padrão editável fora de um Modal", () => {
  it("InputTexto renderiza um campo editável", () => {
    render(<InputTexto label="Nome" value="Ana" onChange={() => {}} />);
    expect(screen.getByLabelText("Nome")).toHaveValue("Ana");
  });
});

describe("Input: dentro de Modal não-visualização", () => {
  it("permanece editável", () => {
    render(
      <Modal variante="editContent" onClose={() => {}}>
        <InputTexto label="Nome" value="Ana" onChange={() => {}} />
      </Modal>,
    );
    expect(screen.getByLabelText("Nome")).toHaveValue("Ana");
  });
});

describe("Input: dentro de Modal em visualização", () => {
  it("InputTexto vira texto estático", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputTexto label="Nome" value="Ana" onChange={() => {}} />
      </Modal>,
    );
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Nome")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });

  it("InputSelect vira texto estático com o label da opção selecionada", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputSelect
          label="Cargo"
          value="ADMIN"
          onChange={() => {}}
          opcoes={[
            { value: "ADMIN", label: "Administrador" },
            { value: "BARBER", label: "Barbeiro" },
          ]}
        />
      </Modal>,
    );
    expect(screen.getByText("Administrador")).toBeInTheDocument();
  });

  it("InputSenha não renderiza nada em visualização", () => {
    const { container } = render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputSenha label="Senha" value="segredo123" onChange={() => {}} />
      </Modal>,
    );
    expect(container.textContent).not.toContain("segredo123");
    expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
  });
});

describe("InputSenha: alternar mostrar/ocultar", () => {
  it("começa como password e alterna para text ao clicar", async () => {
    const user = userEvent.setup();
    render(<InputSenha label="Senha" value="segredo123" onChange={() => {}} />);

    const campo = screen.getByLabelText("Senha") as HTMLInputElement;
    expect(campo.type).toBe("password");

    await user.click(screen.getByLabelText("Mostrar senha"));
    expect(campo.type).toBe("text");

    await user.click(screen.getByLabelText("Ocultar senha"));
    expect(campo.type).toBe("password");
  });
});

describe("Inputs com máscara", () => {
  it("InputTelefone só formata ao atingir o tamanho final, propaga só dígitos ao onChange", async () => {
    const onChangeFinal = vi.fn();
    const user = userEvent.setup();
    render(<ComEstado Comp={InputTelefone} label="Telefone" onChangeFinal={onChangeFinal} />);

    const campo = screen.getByLabelText("Telefone") as HTMLInputElement;
    await user.type(campo, "1198765");
    expect(campo.value).toBe("1198765");

    await user.type(campo, "4321");
    expect(campo.value).toBe("(11) 98765-4321");
    expect(onChangeFinal).toHaveBeenLastCalledWith("11987654321");
  });

  it("InputTelefone em visualização exibe formatado", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputTelefone label="Telefone" value="11987654321" onChange={() => {}} />
      </Modal>,
    );
    expect(screen.getByText("(11) 98765-4321")).toBeInTheDocument();
  });

  it("InputCpf só formata ao atingir 11 dígitos, propaga só dígitos ao onChange", async () => {
    const onChangeFinal = vi.fn();
    const user = userEvent.setup();
    render(<ComEstado Comp={InputCpf} label="CPF" onChangeFinal={onChangeFinal} />);

    const campo = screen.getByLabelText("CPF") as HTMLInputElement;
    await user.type(campo, "123456789");
    expect(campo.value).toBe("123456789");

    await user.type(campo, "00");
    expect(campo.value).toBe("123.456.789-00");
    expect(onChangeFinal).toHaveBeenLastCalledWith("12345678900");
  });

  it("InputCpf em visualização exibe formatado", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputCpf label="CPF" value="12345678900" onChange={() => {}} />
      </Modal>,
    );
    expect(screen.getByText("123.456.789-00")).toBeInTheDocument();
  });

  it("InputNumero mantém só dígitos", async () => {
    const onChangeFinal = vi.fn();
    const user = userEvent.setup();
    render(<ComEstado Comp={InputNumero} label="Quantidade" onChangeFinal={onChangeFinal} />);

    await user.type(screen.getByLabelText("Quantidade"), "abc12def");

    expect(onChangeFinal).toHaveBeenLastCalledWith("12");
  });

  it("InputMoeda exibe o value digitado sem formatar, com o R$ fixo fora do campo", () => {
    render(<InputMoeda label="Preço" value="12,5" onChange={() => {}} />);
    const campo = screen.getByLabelText("Preço") as HTMLInputElement;
    expect(campo.value).toBe("12,5");
    expect(screen.getByText("R$")).toBeInTheDocument();
  });

  it("InputMoeda em visualização exibe formatado", () => {
    render(
      <Modal variante="visualizacao" onClose={() => {}}>
        <InputMoeda label="Preço" value="12.5" onChange={() => {}} />
      </Modal>,
    );
    expect(screen.getByText((texto) => texto.includes("12,50"))).toBeInTheDocument();
  });
});

describe("InputEmail", () => {
  it("renderiza type=email", () => {
    render(<InputEmail label="E-mail" value="" onChange={() => {}} />);
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("type", "email");
  });
});
