"use client";

import { useState } from "react";
import { Plus, X, Check, Store } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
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
      const message = body?.message ?? "Erro ao criar barbershop.";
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
        Nova barbershop
      </Button>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Store size={20} className="text-brand" />
                Nova barbershop
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createBarbershop} className="flex flex-col gap-4">
              <InputTexto
                label="Nome"
                placeholder="Nome da barbershop"
                value={name}
                onChange={setName}
                required
              />

              {error && <p className="text-sm text-red-500">{error}</p>}

              <Button type="submit" icon={Check} loading={creating} className="mt-1 w-full py-2.5">
                Criar barbershop
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
