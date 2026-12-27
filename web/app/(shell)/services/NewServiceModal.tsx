"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check, Tag, User, Clock, DollarSign } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { InputTexto, InputSelect, InputNumero, InputMoeda } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";
import { parseCurrency } from "@/app/lib/formatters/number";

type Barber = {
  id: string;
  name: string;
};

export default function NewServiceModal({
  barbers,
  ownBarberId,
}: {
  barbers: Barber[];
  ownBarberId: string;
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const canCreate =
    me?.permissions.includes("services.createall") ||
    me?.permissions.includes("services.createown") ||
    false;

  const hasFullList = barbers.length > 0;

  const [name, setName] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [price, setPrice] = useState("");
  const [barberId, setBarberId] = useState(hasFullList ? "" : ownBarberId);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);

    const res = await apiFetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        barberId,
        name,
        durationMinutes: Number(durationMinutes),
        price: parseCurrency(price),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao criar serviço.";
      setError(message);
      toast(message, "error");
      setCreating(false);
      return;
    }

    setName("");
    setDurationMinutes("");
    setPrice("");
    setBarberId(hasFullList ? "" : ownBarberId);
    setCreating(false);
    setShowForm(false);
    toast("Serviço criado com sucesso.", "success");
    router.refresh();
  }

  if (!canCreate) {
    return null;
  }

  return (
    <>
      <Button icon={Plus} onClick={() => setShowForm(true)} className="w-full sm:w-auto">
        Novo serviço
      </Button>

      {showForm && (
        <Modal variante="criacao" onClose={() => setShowForm(false)}>
          <Modal.Cabecalho title="Novo serviço" />

          <form onSubmit={createService} className="contents">
            <Modal.Corpo>
              <InputTexto
                label="Nome"
                placeholder="Nome do serviço"
                value={name}
                onChange={setName}
                icon={Tag}
                required
              />

              {hasFullList && (
                <InputSelect
                  label="Barbeiro"
                  placeholder="Selecione o barbeiro"
                  value={barberId}
                  onChange={setBarberId}
                  opcoes={barbers.map((b) => ({ value: b.id, label: b.name }))}
                  icon={User}
                  required
                />
              )}

              <InputNumero
                label="Duração (minutos)"
                placeholder="30"
                value={durationMinutes}
                onChange={setDurationMinutes}
                icon={Clock}
                required
              />

              <InputMoeda
                label="Preço"
                placeholder="50,00"
                value={price}
                onChange={setPrice}
                icon={DollarSign}
                required
              />

              {error && <Modal.Avisos tipo="error">{error}</Modal.Avisos>}
            </Modal.Corpo>

            <Modal.Rodape>
              <Button type="submit" icon={Check} loading={creating} className="w-full py-2.5">
                Criar serviço
              </Button>
            </Modal.Rodape>
          </form>
        </Modal>
      )}
    </>
  );
}
