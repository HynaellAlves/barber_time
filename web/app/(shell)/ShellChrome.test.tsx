import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Home, Store, Users, Scissors, Clock } from "lucide-react";
import type { NavItem } from "@/app/navItems";

const meMock = vi.fn();

vi.mock("@/app/(shell)/contexts/MeContext", () => ({
  useMe: () => meMock(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/app/lib/apiFetch", () => ({
  apiFetch: vi.fn().mockResolvedValue({ ok: true }),
}));

function navItem(href: string, label: string, icon: typeof Home): NavItem {
  return { href, label, description: label, icon, permission: null };
}

const QUATRO_ITENS: NavItem[] = [
  navItem("/admin", "Visão geral", Home),
  navItem("/admin/barbershops", "Barbearias", Store),
  navItem("/admin/users", "Usuários", Users),
  navItem("/services", "Serviços", Scissors),
];

const CINCO_ITENS: NavItem[] = [...QUATRO_ITENS, navItem("/work-schedule", "Horário", Clock)];

let itensMockados: NavItem[] = CINCO_ITENS;

vi.mock("@/app/navItems", () => ({
  get NAV_ITEMS() {
    return itensMockados;
  },
}));

beforeEach(() => {
  itensMockados = CINCO_ITENS;
  meMock.mockReturnValue({
    name: "Ana",
    email: "ana@exemplo.com",
    permissions: [],
    barbershopLinks: [],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function renderShell() {
  const { default: ShellChrome } = await import("./ShellChrome");
  return render(
    <ShellChrome>
      <div>conteudo</div>
    </ShellChrome>,
  );
}

describe("ShellChrome - navegação flutuante", () => {
  it("com 4 itens permitidos: nenhum botao Mais aparece", async () => {
    itensMockados = QUATRO_ITENS;

    await renderShell();

    expect(screen.queryByLabelText("Mais opções")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Visão geral")).toBeInTheDocument();
    expect(screen.getByLabelText("Barbearias")).toBeInTheDocument();
    expect(screen.getByLabelText("Usuários")).toBeInTheDocument();
    expect(screen.getByLabelText("Serviços")).toBeInTheDocument();
  });

  it("com 5 itens permitidos: 4 visiveis direto, 1 atras do botao Mais", async () => {
    await renderShell();

    expect(screen.getByLabelText("Visão geral")).toBeInTheDocument();
    expect(screen.getByLabelText("Barbearias")).toBeInTheDocument();
    expect(screen.getByLabelText("Usuários")).toBeInTheDocument();
    expect(screen.getByLabelText("Serviços")).toBeInTheDocument();

    const botaoMais = screen.getByLabelText("Mais opções");
    expect(botaoMais).toBeInTheDocument();

    await userEvent.click(botaoMais);

    const dropdown = botaoMais.parentElement as HTMLElement;
    expect(within(dropdown).getByRole("link", { name: /Horário/ })).toHaveAttribute(
      "href",
      "/work-schedule",
    );
  });

  it("clicar em um item do Mais fecha o dropdown", async () => {
    await renderShell();

    const botaoMais = screen.getByLabelText("Mais opções");
    await userEvent.click(botaoMais);

    const dropdown = botaoMais.parentElement as HTMLElement;
    const link = within(dropdown).getByRole("link", { name: /Horário/ });
    await userEvent.click(link);

    expect(screen.queryByText("Horário")).not.toBeInTheDocument();
  });

  it("clique fora do Mais fecha o dropdown sem afetar o menu de conta", async () => {
    await renderShell();

    const botaoMais = screen.getByLabelText("Mais opções");
    await userEvent.click(botaoMais);
    expect(screen.getByText("Horário")).toBeInTheDocument();

    await userEvent.click(document.body);

    expect(screen.queryByText("Horário")).not.toBeInTheDocument();
  });

  it("clique dentro do dropdown Mais fecha o menu de conta aberto (clique fora dele)", async () => {
    await renderShell();

    await userEvent.click(screen.getByLabelText("Conta"));
    expect(screen.getByText("Sair da conta")).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("Mais opções"));
    expect(screen.queryByText("Sair da conta")).not.toBeInTheDocument();
  });
});
