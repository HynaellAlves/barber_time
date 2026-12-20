"use client";

import { useState } from "react";
import { Plus, X, Check, Store } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";

export default function NewBarbershopModal() {
  const { invalidar } = useBarbershops();
  const { toast } = useToast();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  async function criarBarbearia(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCriando(true);

    const res = await apiFetch("/api/barbershops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao criar barbershop.";
      setErro(mensagem);
      toast(mensagem, "error");
      setCriando(false);
      return;
    }

    setNome("");
    setCriando(false);
    setMostrarForm(false);
    toast("Barbearia criada com sucesso.", "success");
    invalidar();
  }

  return (
    <>
      <Button icon={Plus} onClick={() => setMostrarForm(true)} className="w-full sm:w-auto">
        Nova barbershop
      </Button>

      {mostrarForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Store size={20} className="text-brand" />
                Nova barbershop
              </h2>
              <button
                onClick={() => setMostrarForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={criarBarbearia} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nome</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand"
                  placeholder="Nome da barbershop"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              {erro && <p className="text-sm text-red-500">{erro}</p>}

              <Button type="submit" icon={Check} carregando={criando} className="mt-1 w-full py-2.5">
                Criar barbershop
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
