"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, UserPlus } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";

type Barbearia = {
  id: string;
  nome: string;
};

export default function NovoUsuarioModal({ barbearias }: { barbearias: Barbearia[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [mostrarForm, setMostrarForm] = useState(false);

  const [userNome, setUserNome] = useState("");
  const [userRole, setUserRole] = useState<"" | "ADMIN" | "BARBEIRO">("");
  const [userEmail, setUserEmail] = useState("");
  const [userSenha, setUserSenha] = useState("");
  const [userBarbeariaId, setUserBarbeariaId] = useState("");
  const [userErro, setUserErro] = useState("");
  const [criando, setCriando] = useState(false);

  async function criarUser(e: React.FormEvent) {
    e.preventDefault();
    setUserErro("");
    setCriando(true);

    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: userNome,
        role: userRole,
        email: userEmail,
        senha: userSenha,
        ...(userRole === "BARBEIRO" ? { barbeariaId: userBarbeariaId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao criar usuário.";
      setUserErro(mensagem);
      toast(mensagem, "error");
      setCriando(false);
      return;
    }

    setUserNome("");
    setUserRole("");
    setUserEmail("");
    setUserSenha("");
    setUserBarbeariaId("");
    setCriando(false);
    setMostrarForm(false);
    toast("Usuário criado com sucesso.", "success");
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setMostrarForm(true)}
        className="flex cursor-pointer items-center gap-1.5 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-surface hover:bg-brand-light"
      >
        <Plus size={16} />
        Novo usuário
      </button>

      {mostrarForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <UserPlus size={20} className="text-brand" />
                Novo usuário
              </h2>
              <button
                onClick={() => setMostrarForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={criarUser} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nome</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  placeholder="Nome completo"
                  value={userNome}
                  onChange={(e) => setUserNome(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Cargo</label>
                <select
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value as "" | "ADMIN" | "BARBEIRO")}
                  required
                >
                  <option value="" disabled>
                    Selecione o cargo
                  </option>
                  <option value="ADMIN">Administrador</option>
                  <option value="BARBEIRO">Barbeiro</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">E-mail</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  type="email"
                  placeholder="nome@exemplo.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Senha</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  type="password"
                  placeholder="Crie uma senha"
                  value={userSenha}
                  onChange={(e) => setUserSenha(e.target.value)}
                  required
                />
              </div>

              {userRole === "BARBEIRO" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Barbearia</label>
                  <select
                    className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                    value={userBarbeariaId}
                    onChange={(e) => setUserBarbeariaId(e.target.value)}
                    required
                  >
                    <option value="">Selecione a barbearia</option>
                    {barbearias.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nome}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {userErro && <p className="text-sm text-red-500">{userErro}</p>}

              <Button type="submit" carregando={criando} className="mt-1 w-full py-2.5">
                Criar usuário
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
