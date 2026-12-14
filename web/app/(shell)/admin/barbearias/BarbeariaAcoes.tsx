"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";
import { useMe } from "../../MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";

type Barbearia = {
  id: string;
  nome: string;
};

export default function BarbeariaAcoes({ barbearia }: { barbearia: Barbearia }) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [nome, setNome] = useState(barbearia.nome);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const podeEditar = me?.permissoes.includes("barbearias.editar") ?? false;

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvando(true);

    const res = await fetch(`/api/barbearias/${barbearia.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao editar barbearia.";
      setErro(mensagem);
      toast(mensagem, "error");
      setSalvando(false);
      return;
    }

    setSalvando(false);
    setMostrarForm(false);
    toast("Barbearia atualizada com sucesso.", "success");
    router.refresh();
  }

  if (!podeEditar) {
    return null;
  }

  return (
    <>
      <Button variant="ghost" onClick={() => setMostrarForm(true)}>
        <Pencil size={14} />
        Editar
      </Button>

      {mostrarForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Pencil size={18} className="text-brand" />
                Editar barbearia
              </h2>
              <button
                onClick={() => setMostrarForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={salvarEdicao} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Nome</label>
                <input
                  className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              {erro && <p className="text-sm text-red-500">{erro}</p>}

              <Button type="submit" carregando={salvando} className="mt-1 w-full py-2.5">
                Salvar
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
