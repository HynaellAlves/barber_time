"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Lock, Unlock, Check, X } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbershop = {
  id: string;
  name: string;
};

type Profile = {
  role: string;
  description: string;
};

type User = {
  id: string;
  name: string;
  role: string;
  deactivatedAt: string | null;
  credential: { email: string };
  barbershopLinks: { barbershopId: string }[];
};

export function UserActionButtons({
  user,
  onEdit,
  onClose,
}: {
  user: User;
  onEdit: () => void;
  onClose: () => void;
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [deactivating, setDeactivating] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  const canEdit = me?.permissions.includes("users.edit") ?? false;
  const canDeactivate = me?.permissions.includes("users.deactivate") ?? false;

  async function deactivate() {
    setDeactivating(true);
    const res = await apiFetch(`/api/users/${user.id}/deactivate`, { method: "POST" });

    if (!res.ok) {
      toast("Erro ao desativar usuário.", "error");
      setDeactivating(false);
      return;
    }

    toast("Usuário desativado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  async function reactivate() {
    setReactivating(true);
    const res = await apiFetch(`/api/users/${user.id}/reactivate`, { method: "POST" });

    if (!res.ok) {
      toast("Erro ao reativar usuário.", "error");
      setReactivating(false);
      return;
    }

    toast("Usuário reativado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  if (!canEdit && !canDeactivate) {
    return null;
  }

  return (
    <>
      {canEdit && (
        <Button variant="ghost" icon={Pencil} onClick={onEdit}>
          Editar
        </Button>
      )}
      {canDeactivate && !user.deactivatedAt && (
        <Button variant="danger" icon={Lock} onClick={() => setConfirmingDeactivate(true)}>
          Desativar
        </Button>
      )}
      {canDeactivate && user.deactivatedAt && (
        <Button variant="ghost" icon={Unlock} onClick={reactivate} loading={reactivating}>
          Reativar
        </Button>
      )}

      {confirmingDeactivate && (
        <ConfirmModal
          title="Desativar usuário"
          message={`Desativar o acesso de ${user.name}?`}
          icon={Lock}
          loading={deactivating}
          onConfirm={deactivate}
          onClose={() => setConfirmingDeactivate(false)}
        />
      )}
    </>
  );
}

export function UserEditForm({
  user,
  barbershops,
  profiles,
  onSaved,
  onCancel,
}: {
  user: User;
  barbershops: Barbershop[];
  profiles: Profile[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.credential.email);
  const [role, setRole] = useState(user.role);
  const [barbershopId, setBarbershopId] = useState(
    user.barbershopLinks[0]?.barbershopId ?? "",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await apiFetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        role,
        ...(role === "BARBER" ? { barbershopId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar usuário.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Usuário atualizado com sucesso.", "success");
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={saveEdit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">Nome</label>
        <input
          className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          value={name}
          onChange={(e) => setName(e.target.value)}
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
            value={barbershopId}
            onChange={(e) => setBarbershopId(e.target.value)}
            required
          >
            <option value="">Selecione a barbershop</option>
            {barbershops.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="mt-1 flex justify-end gap-2">
        <Button
          variant="ghost"
          icon={X}
          onClick={onCancel}
          disabled={saving}
          className="font-semibold"
        >
          Cancelar
        </Button>
        <Button type="submit" icon={Check} loading={saving}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
