"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Lock, Unlock, Check, X, Trash2 } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { InputTexto, InputNumero, InputMoeda } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";
import { parseCurrency } from "@/app/lib/formatters/number";

type Service = {
  id: string;
  barberId: string;
  name: string;
  durationMinutes: number;
  price: string;
  deactivatedAt: string | null;
};

function canManage(permissions: string[] | undefined) {
  return (
    (permissions?.includes("services.editall") || permissions?.includes("services.editown")) ??
    false
  );
}

function canDelete(permissions: string[] | undefined) {
  return (
    (permissions?.includes("services.deleteall") || permissions?.includes("services.deleteown")) ??
    false
  );
}

export function ServiceActionButtons({
  service,
  onEdit,
  onClose,
}: {
  service: Service;
  onEdit: () => void;
  onClose: () => void;
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [deactivating, setDeactivating] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const canEdit = canManage(me?.permissions);
  const canRemove = canDelete(me?.permissions);

  async function deactivate() {
    setDeactivating(true);
    const res = await apiFetch(`/api/services/${service.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: false }),
    });

    if (!res.ok) {
      toast("Erro ao desativar serviço.", "error");
      setDeactivating(false);
      return;
    }

    toast("Serviço desativado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  async function reactivate() {
    setReactivating(true);
    const res = await apiFetch(`/api/services/${service.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: true }),
    });

    if (!res.ok) {
      toast("Erro ao reativar serviço.", "error");
      setReactivating(false);
      return;
    }

    toast("Serviço reativado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  async function hardDelete() {
    setDeleting(true);
    const res = await apiFetch(`/api/services/${service.id}`, { method: "DELETE" });

    if (!res.ok) {
      toast("Erro ao excluir serviço.", "error");
      setDeleting(false);
      return;
    }

    toast("Serviço excluído permanentemente.", "success");
    router.refresh();
    onClose();
  }

  if (!canEdit && !canRemove) {
    return null;
  }

  return (
    <>
      {canEdit && (
        <Button variant="ghost" icon={Pencil} onClick={onEdit}>
          Editar
        </Button>
      )}
      {canEdit && !service.deactivatedAt && (
        <Button variant="danger" icon={Lock} onClick={() => setConfirmingDeactivate(true)}>
          Desativar
        </Button>
      )}
      {canEdit && service.deactivatedAt && (
        <Button variant="ghost" icon={Unlock} onClick={reactivate} loading={reactivating}>
          Reativar
        </Button>
      )}
      {canRemove && (
        <Button variant="danger" icon={Trash2} onClick={() => setConfirmingDelete(true)}>
          Excluir permanentemente
        </Button>
      )}

      {confirmingDeactivate && (
        <ConfirmModal
          title="Desativar serviço"
          message={`Desativar o serviço "${service.name}"?`}
          icon={Lock}
          loading={deactivating}
          onConfirm={deactivate}
          onClose={() => setConfirmingDeactivate(false)}
        />
      )}

      {confirmingDelete && (
        <ConfirmModal
          title="Excluir serviço permanentemente"
          message={`Excluir "${service.name}" para sempre? Essa ação não pode ser desfeita.`}
          icon={Trash2}
          loading={deleting}
          onConfirm={hardDelete}
          onClose={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

export function ServiceEditForm({
  service,
  onSaved,
  onCancel,
}: {
  service: Service;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState(service.name);
  const [durationMinutes, setDurationMinutes] = useState(String(service.durationMinutes));
  const [price, setPrice] = useState(service.price);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await apiFetch(`/api/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        durationMinutes: Number(durationMinutes),
        price: parseCurrency(price),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar serviço.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Serviço atualizado com sucesso.", "success");
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={saveEdit} className="flex flex-col gap-4">
      <InputTexto label="Nome" value={name} onChange={setName} required />

      <InputNumero
        label="Duração (minutos)"
        value={durationMinutes}
        onChange={setDurationMinutes}
        required
      />

      <InputMoeda label="Preço" value={price} onChange={setPrice} required />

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
