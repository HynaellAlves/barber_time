"use client";

import { useState } from "react";
import { Plus, Check, Tag } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { InputTexto } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";

export default function NewBarbershopModal() {
  const { invalidate } = useBarbershops();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  async function createBarbershop(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);

    const res = await apiFetch("/api/barbershops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao criar barbearia.";
      setError(message);
      toast(message, "error");
      setCreating(false);
      return;
    }

    setName("");
    setCreating(false);
    setShowForm(false);
    toast("Barbearia criada com sucesso.", "success");
    invalidate();
  }

  return (
    <>
      <Button icon={Plus} onClick={() => setShowForm(true)} className="w-full sm:w-auto">
        Nova barbearia
      </Button>

      {showForm && (
        <Modal variante="criacao" onClose={() => setShowForm(false)}>
          <Modal.Cabecalho title="Nova barbearia" />

          <form onSubmit={createBarbershop} className="contents">
            <Modal.Corpo>
              <InputTexto
                label="Nome"
                placeholder="Nome da barbearia"
                value={name}
                onChange={setName}
                icon={Tag}
                required
              />

              {error && <Modal.Avisos tipo="error">{error}</Modal.Avisos>}
            </Modal.Corpo>

            <Modal.Rodape>
              <Button type="submit" icon={Check} loading={creating} className="w-full py-2.5">
                Criar barbearia
              </Button>
            </Modal.Rodape>
          </form>
        </Modal>
      )}
    </>
  );
}
