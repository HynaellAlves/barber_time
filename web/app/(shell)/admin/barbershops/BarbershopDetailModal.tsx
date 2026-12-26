"use client";

import { useState } from "react";
import { Store, X, Check } from "lucide-react";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import { useToast } from "@/app/components/ToastProvider";
import { useRouter } from "next/navigation";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { InputTexto } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";
import { BarbershopActionButtons } from "./BarbershopActions";

type Barbershop = {
  id: string;
  name: string;
};

export default function BarbershopDetailModal({
  barbershop,
  onClose,
}: {
  barbershop: Barbershop;
  onClose: () => void;
}) {
  const router = useRouter();
  const { invalidate } = useBarbershops();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(barbershop.name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function cancelarEdicao() {
    setName(barbershop.name);
    setError("");
    setEditing(false);
  }

  async function salvar(e: React.FormEvent) {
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
      const message = body?.message ?? "Erro ao editar barbearia.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Barbearia atualizada com sucesso.", "success");
    invalidate();
    router.refresh();
    setEditing(false);
  }

  return (
    <Modal variante={editing ? "editContent" : "detalhe"} onClose={onClose}>
      <Modal.Cabecalho title="Barbearia" icon={Store} />

      <form onSubmit={salvar} className="contents">
        <Modal.Corpo>
          <InputTexto label="Nome" value={name} onChange={setName} required />
          {editing && error && <p className="text-sm text-red-500">{error}</p>}
        </Modal.Corpo>

        <Modal.Rodape>
          {editing ? (
            <>
              <Button
                type="button"
                variant="ghost"
                icon={X}
                onClick={cancelarEdicao}
                disabled={saving}
                className="font-semibold"
              >
                Cancelar
              </Button>
              <Button type="submit" icon={Check} loading={saving}>
                Salvar
              </Button>
            </>
          ) : (
            <BarbershopActionButtons
              barbershop={barbershop}
              onEdit={() => setEditing(true)}
              onClose={onClose}
            />
          )}
        </Modal.Rodape>
      </form>
    </Modal>
  );
}
