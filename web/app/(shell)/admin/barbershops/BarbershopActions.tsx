"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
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
      toast("Erro ao excluir barbearia.", "error");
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
          title="Excluir barbearia"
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

