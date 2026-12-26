"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Check, ShieldPlus } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { InputTexto } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";

export default function NewProfileModal() {
  const router = useRouter();
  const { toast } = useToast();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescricao] = useState("");
  const [error, setError] = useState("");
  const [criando, setCriando] = useState(false);

  async function criarPerfil(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCriando(true);

    const res = await apiFetch("/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao criar profile.";
      setError(message);
      toast(message, "error");
      setCriando(false);
      return;
    }

    setName("");
    setDescricao("");
    setCriando(false);
    setMostrarForm(false);
    toast("Perfil criado com sucesso.", "success");
    router.refresh();
  }

  return (
    <>
      <Button icon={Plus} onClick={() => setMostrarForm(true)} className="w-full sm:w-auto">
        Novo profile
      </Button>

      {mostrarForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <ShieldPlus size={20} className="text-brand" />
                Novo profile
              </h2>
              <button
                onClick={() => setMostrarForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={criarPerfil} className="flex flex-col gap-4">
              <InputTexto
                label="Nome"
                placeholder="Ex: Gerente, Recepcionista"
                value={name}
                onChange={setName}
                required
              />

              <InputTexto
                label="Descrição"
                placeholder="Descrição do profile"
                value={description}
                onChange={setDescricao}
                required
              />

              {error && <p className="text-sm text-red-500">{error}</p>}

              <Button type="submit" icon={Check} loading={criando} className="mt-1 w-full py-2.5">
                Criar profile
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
