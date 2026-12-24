"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Lock, Unlock, Check, X } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type Service = {
  id: string;
  barbershopId: string;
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

  const canEdit = canManage(me?.permissions);

  async function deactivate() {
    setDeactivating(true);
    const res = await apiFetch(`/api/services/${service.id}/deactivate`, { method: "POST" });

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
    const res = await apiFetch(`/api/services/${service.id}/reactivate`, { method: "POST" });

    if (!res.ok) {
      toast("Erro ao reativar serviço.", "error");
      setReactivating(false);
      return;
    }

    toast("Serviço reativado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  if (!canEdit) {
    return null;
  }

  return (
    <>
      <Button variant="ghost" icon={Pencil} onClick={onEdit}>
        Editar
      </Button>
      {!service.deactivatedAt && (
        <Button variant="danger" icon={Lock} onClick={() => setConfirmingDeactivate(true)}>
          Desativar
        </Button>
      )}
      {service.deactivatedAt && (
        <Button variant="ghost" icon={Unlock} onClick={reactivate} loading={reactivating}>
          Reativar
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
        price: Number(price),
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
        <label className="text-xs font-medium text-muted-foreground">Duração (minutos)</label>
        <input
          className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          type="number"
          min="1"
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">Preço (R$)</label>
        <input
          className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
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
