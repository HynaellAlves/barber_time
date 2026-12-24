"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Scissors, Check } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbershop = {
  id: string;
  name: string;
};

export default function NewServiceModal({
  barbershops,
  ownBarbershopIds,
}: {
  barbershops: Barbershop[];
  ownBarbershopIds: string[];
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const canCreate =
    me?.permissions.includes("services.createall") ||
    me?.permissions.includes("services.createown") ||
    false;

  const hasFullList = barbershops.length > 0;
  const singleOwnBarbershopId = !hasFullList && ownBarbershopIds.length === 1
    ? ownBarbershopIds[0]
    : "";

  const [name, setName] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [price, setPrice] = useState("");
  const [barbershopId, setBarbershopId] = useState(singleOwnBarbershopId);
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
        barbershopId,
        name,
        durationMinutes: Number(durationMinutes),
        price: Number(price),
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
    setBarbershopId(singleOwnBarbershopId);
    setCreating(false);
    setShowForm(false);
    toast("Serviço criado com sucesso.", "success");
    router.refresh();
  }

  if (!canCreate) {
    return null;
  }

  const barbershopOptions = hasFullList
    ? barbershops
    : ownBarbershopIds.map((id) => ({ id, name: id }));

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
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nome</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  placeholder="Nome do serviço"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              {(barbershopOptions.length > 1 || hasFullList) && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Barbearia</label>
                  <select
                    className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                    value={barbershopId}
                    onChange={(e) => setBarbershopId(e.target.value)}
                    required
                  >
                    <option value="">Selecione a barbershop</option>
                    {barbershopOptions.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Duração (minutos)
                </label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  type="number"
                  min="1"
                  placeholder="30"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Preço (R$)</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="50.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>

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
