"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Scissors, User, LogOut, Sun, Moon, MoreHorizontal } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import Button from "@/app/components/Button";
import { NAV_ITEMS as TABS, type NavItem } from "@/app/navItems";
import { apiFetch } from "@/app/lib/apiFetch";

const ITENS_VISIVEIS_MOBILE = 4;

function NavButton({
  tab,
  active,
  className = "",
}: {
  tab: NavItem;
  active: boolean;
  className?: string;
}) {
  const Icon = tab.icon;
  return (
    <Link
      href={tab.href}
      title={tab.label}
      aria-label={tab.label}
      className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-xl ring-1 transition-colors ${
        active
          ? "bg-brand text-surface ring-brand"
          : "bg-background text-muted-foreground ring-border-subtle hover:bg-brand hover:text-surface hover:ring-brand"
      } ${className}`}
    >
      <Icon size={20} />
    </Link>
  );
}

export default function ShellChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const [menuAberto, setMenuAberto] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [saindo, setSaindo] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const maisRef = useRef<HTMLDivElement>(null);

  async function handleLogout() {
    setSaindo(true);
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  function alternarTema() {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
    sessionStorage.setItem("theme", newTheme);
  }

  useEffect(() => {
    if (document.documentElement.classList.contains("dark")) {
      // Sincroniza com a classe dark aplicada no <html> antes da hidratacao; nao ha outra
      // forma SSR-safe de ler isso.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme("dark");
    }
  }, []);

  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAberto(false);
      }
      if (maisRef.current && !maisRef.current.contains(e.target as Node)) {
        setMaisAberto(false);
      }
    }
    document.addEventListener("mousedown", handleClickFora);
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex px-4 pt-6 sm:px-8">
        <Link href="/" className="flex items-center gap-2">
          <Scissors size={20} className="text-brand" />
          <span className="text-lg font-bold text-foreground">
            BARBER <span className="text-brand">TIME</span>
          </span>
        </Link>
      </div>

      <button
        onClick={alternarTema}
        className="fixed right-20 top-6 z-50 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-muted-bg text-muted-foreground shadow-xl hover:text-foreground"
        aria-label="Alternar theme"
      >
        {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
      </button>

      <div ref={menuRef} className="fixed right-6 top-6 z-50">
        <button
          onClick={() => setMenuAberto((v) => !v)}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-muted-bg text-muted-foreground shadow-xl hover:text-foreground"
          aria-label="Conta"
        >
          <User size={16} />
        </button>

        {menuAberto && (
          <div className="absolute right-0 top-11 w-56 rounded-md border border-border-subtle bg-background p-1 shadow-xl">
            {me && (
              <div className="px-3 py-2">
                <p className="text-sm font-semibold text-foreground">{me.name}</p>
                <p className="text-xs text-muted-foreground">{me.email}</p>
              </div>
            )}
            <div className="my-1 border-t border-border-subtle" />
            <Button
              variant="danger"
              icon={LogOut}
              onClick={handleLogout}
              loading={saindo}
              className="w-full justify-start !text-red-500"
            >
              Sair da conta
            </Button>
          </div>
        )}
      </div>

      <main className="flex-1 px-4 py-8 pb-24 sm:px-8 sm:pb-8 sm:pl-24">
        {/* key pela identidade: com cacheComponents o Next preserva estado de
            componentes client (Activity) entre navegacoes, inclusive apos
            trocar de usuario. Isso forca o React a descartar e recriar o
            conteudo da pagina quando o usuario logado muda. */}
        <div key={me?.email ?? "anon"}>{children}</div>
      </main>

      {(() => {
        const tabsPermitidos = TABS.filter((tab) => {
          if (!tab.permission) return true;
          const required = Array.isArray(tab.permission) ? tab.permission : [tab.permission];
          return required.some((permission) => me?.permissions.includes(permission));
        });
        const tabsVisiveis = tabsPermitidos.slice(0, ITENS_VISIVEIS_MOBILE);
        const tabsOverflow = tabsPermitidos.slice(ITENS_VISIVEIS_MOBILE);

        return (
          <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center gap-3 sm:left-6 sm:top-24 sm:inset-x-auto sm:bottom-auto sm:flex-col">
            {tabsVisiveis.map((tab) => (
              <NavButton key={tab.href} tab={tab} active={pathname === tab.href} />
            ))}

            {tabsOverflow.length > 0 && (
              <div ref={maisRef} className="relative sm:hidden">
                <button
                  onClick={() => setMaisAberto((v) => !v)}
                  aria-label="Mais opções"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground shadow-xl ring-1 ring-border-subtle hover:bg-brand hover:text-surface hover:ring-brand"
                >
                  <MoreHorizontal size={20} />
                </button>

                {maisAberto && (
                  <div className="absolute bottom-14 left-1/2 w-56 -translate-x-1/2 rounded-md border border-border-subtle bg-background p-1 shadow-xl">
                    {tabsOverflow.map((tab) => {
                      const Icon = tab.icon;
                      const active = pathname === tab.href;
                      return (
                        <Link
                          key={tab.href}
                          href={tab.href}
                          onClick={() => setMaisAberto(false)}
                          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
                            active
                              ? "bg-brand text-surface"
                              : "text-muted-foreground hover:bg-muted-bg hover:text-foreground"
                          }`}
                        >
                          <Icon size={16} />
                          {tab.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tabsOverflow.map((tab) => (
              <NavButton
                key={tab.href}
                tab={tab}
                active={pathname === tab.href}
                className="hidden sm:flex"
              />
            ))}
          </div>
        );
      })()}
    </div>
  );
}
