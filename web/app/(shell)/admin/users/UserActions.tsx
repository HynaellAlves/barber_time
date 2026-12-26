"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Lock, Unlock } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type User = {
  id: string;
  name: string;
  role: string;
  deactivatedAt: string | null;
  credential: { email: string };
  barbershopUsers: { barbershopId: string }[];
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

