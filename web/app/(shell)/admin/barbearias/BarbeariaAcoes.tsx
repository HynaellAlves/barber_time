"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X, Check } from "lucide-react";
import { useMe } from "../../MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";

type Barbearia = {
  id: string;
  nome: string;
};

export function BarbeariaAcoesBotoes({
  onEditar,
}: {
  onEditar: () => void;
}) {
  const me = useMe();
  const podeEditar = me?.permissoes.includes("barbearias.editar") ?? false;

  if (!podeEditar) {
    return null;
  }

  return (
    <Button variant="ghost" icon={Pencil} onClick={onEditar}>
      Editar
    </Button>
  );
}

export function BarbeariaFormEdicao({
  barbearia,
  onSalvo,
  onCancelar,
}: {
  barbearia: Barbearia;
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [nome, setNome] = useState(barbearia.nome);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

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
    toast("Barbearia atualizada com sucesso.", "success");
    router.refresh();
    onSalvo();
  }

  return (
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

      <div className="mt-1 flex justify-end gap-2">
        <Button
          variant="ghost"
          icon={X}
          onClick={onCancelar}
          disabled={salvando}
          className="font-semibold"
        >
          Cancelar
        </Button>
        <Button type="submit" icon={Check} carregando={salvando}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
