import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider, useToast } from "./ToastProvider";

function DisparadorDeToast() {
  const { toast } = useToast();
  return <button onClick={() => toast("Operação concluída.", "success")}>Disparar</button>;
}

describe("ToastProvider / useToast", () => {
  it("exibe a mensagem do toast apos chamar toast()", async () => {
    render(
      <ToastProvider>
        <DisparadorDeToast />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Disparar" }));

    expect(screen.getByText("Operação concluída.")).toBeInTheDocument();
  });

  it("remove o toast ao clicar em Fechar", async () => {
    render(
      <ToastProvider>
        <DisparadorDeToast />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Disparar" }));
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(screen.queryByText("Operação concluída.")).not.toBeInTheDocument();
  });

  it("lanca erro quando useToast e usado fora do provider", () => {
    function SemProvider() {
      useToast();
      return null;
    }

    expect(() => render(<SemProvider />)).toThrow(
      "useToast deve ser usado dentro de ToastProvider",
    );
  });
});
