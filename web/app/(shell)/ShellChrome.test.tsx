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

const ITENS: NavItem[] = [
  navItem("/admin", "Visão geral", Home),
  navItem("/admin/barbershops", "Barbearias", Store),
  navItem("/admin/users", "Usuários", Users),
  navItem("/services", "Serviços", Scissors),
  navItem("/work-schedule", "Horário", Clock),
];

vi.mock("@/app/navItems", () => ({
  get NAV_ITEMS() {
    return ITENS;
  },
}));

beforeEach(() => {
  meMock.mockReturnValue({
    name: "Ana",
    email: "ana@exemplo.com",
    permissions: [],
    barbershopId: null,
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

function menuMobileContainer() {
  return screen.getByLabelText("Menu").parentElement as HTMLElement;
}

describe("ShellChrome - navegação flutuante", () => {
  it("menu mobile começa fechado: só o botão de menu aparece nele", async () => {
    await renderShell();

    const container = menuMobileContainer();
    expect(screen.getByLabelText("Menu")).toBeInTheDocument();
    for (const item of ITENS) {
      expect(within(container).queryByLabelText(item.label)).not.toBeInTheDocument();
    }
  });

  it("clicar no menu abre todos os itens empilhados", async () => {
    await renderShell();

    await userEvent.click(screen.getByLabelText("Menu"));

    const container = menuMobileContainer();
    for (const item of ITENS) {
      expect(within(container).getByLabelText(item.label)).toBeInTheDocument();
    }
  });

  it("clicar em um item do menu fecha a lista", async () => {
    await renderShell();

    await userEvent.click(screen.getByLabelText("Menu"));

    const container = menuMobileContainer();
    await userEvent.click(within(container).getByLabelText("Horário"));

    expect(within(container).queryByLabelText("Horário")).not.toBeInTheDocument();
  });

  it("clique fora do menu fecha a lista sem afetar o menu de conta", async () => {
    await renderShell();

    await userEvent.click(screen.getByLabelText("Menu"));
    const container = menuMobileContainer();
    expect(within(container).getByLabelText("Horário")).toBeInTheDocument();

    await userEvent.click(document.body);

    expect(within(container).queryByLabelText("Horário")).not.toBeInTheDocument();
  });

  it("clique dentro do menu de navegação fecha o menu de conta aberto (clique fora dele)", async () => {
    await renderShell();

    await userEvent.click(screen.getByLabelText("Conta"));
    expect(screen.getByText("Sair da conta")).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("Menu"));
    expect(screen.queryByText("Sair da conta")).not.toBeInTheDocument();
  });
});
