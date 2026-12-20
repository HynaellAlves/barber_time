"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Lock, Unlock, Check, X } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbearia = {
  id: string;
  nome: string;
};

type Perfil = {
  role: string;
  description: string;
};

type User = {
  id: string;
  nome: string;
  role: string;
  deactivatedAt: string | null;
  credencial: { email: string };
  barbeariaVinculos: { barbeariaId: string }[];
};

export function UserActionsBotoes({
  user,
  onEditar,
  onFechar,
}: {
  user: User;
  onEditar: () => void;
  onFechar: () => void;
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [desativando, setDesativando] = useState(false);
  const [reativando, setReativando] = useState(false);
  const [confirmandoDesativar, setConfirmandoDesativar] = useState(false);

  const podeEditar = me?.permissions.includes("users.edit") ?? false;
  const podeDesativar = me?.permissions.includes("users.deactivate") ?? false;

  async function desativar() {
    setDesativando(true);
    const res = await apiFetch(`/api/users/${user.id}/deactivate`, { method: "POST" });

    if (!res.ok) {
      toast("Erro ao desativar usuário.", "error");
      setDesativando(false);
      return;
    }

    toast("Usuário desativado com sucesso.", "success");
    router.refresh();
    onFechar();
  }

  async function reativar() {
    setReativando(true);
    const res = await apiFetch(`/api/users/${user.id}/reactivate`, { method: "POST" });

    if (!res.ok) {
      toast("Erro ao reativar usuário.", "error");
      setReativando(false);
      return;
    }

    toast("Usuário reativado com sucesso.", "success");
    router.refresh();
    onFechar();
  }

  if (!podeEditar && !podeDesativar) {
    return null;
  }

  return (
    <>
      {podeEditar && (
        <Button variant="ghost" icon={Pencil} onClick={onEditar}>
          Editar
        </Button>
      )}
      {podeDesativar && !user.deactivatedAt && (
        <Button variant="danger" icon={Lock} onClick={() => setConfirmandoDesativar(true)}>
          Desativar
        </Button>
      )}
      {podeDesativar && user.deactivatedAt && (
        <Button variant="ghost" icon={Unlock} onClick={reativar} carregando={reativando}>
          Reativar
        </Button>
      )}

      {confirmandoDesativar && (
        <ConfirmModal
          title="Desativar usuário"
          mensagem={`Desativar o acesso de ${user.nome}?`}
          icon={Lock}
          carregando={desativando}
          onConfirm={desativar}
          onClose={() => setConfirmandoDesativar(false)}
        />
      )}
    </>
  );
}

export function UsuarioFormEdicao({
  user,
  barbearias,
  profiles,
  onSalvo,
  onCancelar,
}: {
  user: User;
  barbearias: Barbearia[];
  profiles: Perfil[];
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [nome, setNome] = useState(user.nome);
  const [email, setEmail] = useState(user.credencial.email);
  const [role, setRole] = useState(user.role);
  const [barbeariaId, setBarbeariaId] = useState(
    user.barbeariaVinculos[0]?.barbeariaId ?? "",
  );
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvando(true);

    const res = await apiFetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome,
        email,
        role,
        ...(role === "BARBER" ? { barbeariaId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao editar usuário.";
      setErro(mensagem);
      toast(mensagem, "error");
      setSalvando(false);
      return;
    }

    setSalvando(false);
    toast("Usuário atualizado com sucesso.", "success");
    router.refresh();
    onSalvo();
  }

  return (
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

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">Cargo</label>
        <select
          className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        >
          {!profiles.some((p) => p.role === user.role) && (
            <option value={user.role}>{user.role}</option>
          )}
          {profiles.map((p) => (
            <option key={p.role} value={p.role}>
              {p.description}
            </option>
          ))}
        </select>
      </div>

      {role === "BARBER" && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Barbearia</label>
          <select
            className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
            value={barbeariaId}
            onChange={(e) => setBarbeariaId(e.target.value)}
            required
          >
            <option value="">Selecione a barbershop</option>
            {barbearias.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nome}
              </option>
            ))}
          </select>
        </div>
      )}

      {erro && <p className="text-sm text-red-500">{erro}</p>}

      <div className="mt-1 flex justify-end gap-2">
        <Button
          variant="ghost"
          icon={X}
          onClick={onCancelar}
          disabled={salvando}
          className="font-semibold"
        >
          Cancelar
        </Button>
        <Button type="submit" icon={Check} carregando={salvando}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
