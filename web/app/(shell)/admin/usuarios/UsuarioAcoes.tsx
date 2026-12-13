"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Ban, X } from "lucide-react";
import { useMe } from "../../MeContext";

type Barbearia = {
  id: string;
  nome: string;
};

type User = {
  id: string;
  nome: string;
  role: "ADMIN" | "BARBEIRO";
  desactiveAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

export default function UsuarioAcoes({
  user,
  barbearias,
}: {
  user: User;
  barbearias: Barbearia[];
}) {
  const me = useMe();
  const router = useRouter();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nome, setNome] = useState(user.nome);
  const [email, setEmail] = useState(user.credencial.email);
  const [barbeariaId, setBarbeariaId] = useState(
    user.barbeariaVinculos[0]?.barbeariaId ?? "",
  );
  const [erro, setErro] = useState("");

  const podeEditar = me?.permissoes.includes("usuarios.editar") ?? false;
  const podeDesativar = me?.permissoes.includes("usuarios.desativar") ?? false;

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome,
        email,
        ...(user.role === "BARBEIRO" ? { barbeariaId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErro(body?.message ?? "Erro ao editar usuário.");
      return;
    }

    setMostrarForm(false);
    router.refresh();
  }

  async function desativar() {
    if (!window.confirm(`Desativar o acesso de ${user.nome}?`)) {
      return;
    }

    await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    router.refresh();
  }

  if (!podeEditar && !podeDesativar) {
    return null;
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {podeEditar && (
        <button
          onClick={() => setMostrarForm(true)}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-foreground"
          aria-label="Editar usuário"
        >
          <Pencil size={14} />
        </button>
      )}
      {podeDesativar && !user.desactiveAt && (
        <button
          onClick={desativar}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
          aria-label="Desativar usuário"
        >
          <Ban size={14} />
        </button>
      )}

      {mostrarForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Pencil size={18} className="text-brand" />
                Editar usuário
              </h2>
              <button
                onClick={() => setMostrarForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={salvarEdicao} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nome</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">E-mail</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {user.role === "BARBEIRO" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Barbearia</label>
                  <select
                    className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                    value={barbeariaId}
                    onChange={(e) => setBarbeariaId(e.target.value)}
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

              {erro && <p className="text-sm text-red-500">{erro}</p>}

              <button
                type="submit"
                className="mt-1 cursor-pointer rounded-md bg-brand py-2.5 text-sm font-semibold text-surface hover:bg-brand-light"
              >
                Salvar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
