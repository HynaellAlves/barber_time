"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Scissors, Check } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Scissors size={20} className="text-brand" />
                Novo serviço
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createService} className="flex flex-col gap-4">
              <InputTexto
                label="Nome"
                placeholder="Nome do serviço"
                value={name}
                onChange={setName}
                required
              />

              {hasFullList && (
                <InputSelect
                  label="Barbeiro"
                  placeholder="Selecione o barbeiro"
                  value={barberId}
                  onChange={setBarberId}
                  opcoes={barbers.map((b) => ({ value: b.id, label: b.name }))}
                  required
                />
              )}

              <InputNumero
                label="Duração (minutos)"
                placeholder="30"
                value={durationMinutes}
                onChange={setDurationMinutes}
                required
              />

              <InputMoeda
                label="Preço"
                placeholder="50,00"
                value={price}
                onChange={setPrice}
                required
              />

              {error && <p className="text-sm text-red-500">{error}</p>}

              <Button type="submit" icon={Check} loading={creating} className="mt-1 w-full py-2.5">
                Criar serviço
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
