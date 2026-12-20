"use client";

import { useState } from "react";
import { Pencil, X, Check, Trash2 } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbershop = {
  id: string;
  name: string;
};

export function BarbershopActionButtons({
  barbershop,
  onEdit,
  onClose,
}: {
  barbershop: Barbershop;
  onEdit: () => void;
  onClose: () => void;
}) {
  const me = useMe();
  const { invalidate } = useBarbershops();
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const canEdit = me?.permissions.includes("barbershops.edit") ?? false;
  const canDelete = me?.permissions.includes("barbershops.delete") ?? false;

  async function remove() {
    setDeleting(true);
    const res = await apiFetch(`/api/barbershops/${barbershop.id}`, { method: "DELETE" });

    if (!res.ok) {
      toast("Erro ao excluir barbershop.", "error");
      setDeleting(false);
      return;
    }

    toast("Barbearia excluída com sucesso.", "success");
    invalidate();
    onClose();
  }

  if (!canEdit && !canDelete) {
    return null;
  }

  return (
    <>
      {canEdit && (
        <Button variant="ghost" icon={Pencil} onClick={onEdit}>
          Editar
        </Button>
      )}
      {canDelete && (
        <Button variant="danger" icon={Trash2} onClick={() => setConfirmingDelete(true)}>
          Excluir
        </Button>
      )}

      {confirmingDelete && (
        <ConfirmModal
          title="Excluir barbershop"
          message={`Excluir definitivamente ${barbershop.name}? Essa ação não pode ser desfeita.`}
          icon={Trash2}
          loading={deleting}
          onConfirm={remove}
          onClose={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

export function BarbershopEditForm({
  barbershop,
  onSaved,
  onCancel,
}: {
  barbershop: Barbershop;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { invalidate } = useBarbershops();
  const { toast } = useToast();
  const [name, setName] = useState(barbershop.name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await apiFetch(`/api/barbershops/${barbershop.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar barbershop.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Barbearia atualizada com sucesso.", "success");
    invalidate();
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
