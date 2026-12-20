"use client";

import { useState } from "react";
import { Pencil, X, Check, Trash2 } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useBarbershops } from "@/app/(shell)/contexts/BarbershopsContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import ConfirmModal from "@/app/components/ConfirmModal";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbearia = {
  id: string;
  nome: string;
};

export function BarbershopActionsBotoes({
  barbershop,
  onEditar,
  onFechar,
}: {
  barbershop: Barbearia;
  onEditar: () => void;
  onFechar: () => void;
}) {
  const me = useMe();
  const { invalidar } = useBarbershops();
  const { toast } = useToast();
  const [excluindo, setExcluindo] = useState(false);
  const [confirmandoExcluir, setConfirmandoExcluir] = useState(false);

  const podeEditar = me?.permissions.includes("barbershops.edit") ?? false;
  const podeExcluir = me?.permissions.includes("barbershops.delete") ?? false;

  async function excluir() {
    setExcluindo(true);
    const res = await apiFetch(`/api/barbershops/${barbershop.id}`, { method: "DELETE" });

    if (!res.ok) {
      toast("Erro ao excluir barbershop.", "error");
      setExcluindo(false);
      return;
    }

    toast("Barbearia excluída com sucesso.", "success");
    invalidar();
    onFechar();
  }

  if (!podeEditar && !podeExcluir) {
    return null;
  }

  return (
    <>
      {podeEditar && (
        <Button variant="ghost" icon={Pencil} onClick={onEditar}>
          Editar
        </Button>
      )}
      {podeExcluir && (
        <Button variant="danger" icon={Trash2} onClick={() => setConfirmandoExcluir(true)}>
          Excluir
        </Button>
      )}

      {confirmandoExcluir && (
        <ConfirmModal
          title="Excluir barbershop"
          mensagem={`Excluir definitivamente ${barbershop.nome}? Essa ação não pode ser desfeita.`}
          icon={Trash2}
          carregando={excluindo}
          onConfirm={excluir}
          onClose={() => setConfirmandoExcluir(false)}
        />
      )}
    </>
  );
}

export function BarbeariaFormEdicao({
  barbershop,
  onSalvo,
  onCancelar,
}: {
  barbershop: Barbearia;
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const { invalidar } = useBarbershops();
  const { toast } = useToast();
  const [nome, setNome] = useState(barbershop.nome);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  async function salvarEdicao(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSalvando(true);

    const res = await apiFetch(`/api/barbershops/${barbershop.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao editar barbershop.";
      setErro(mensagem);
      toast(mensagem, "error");
      setSalvando(false);
      return;
    }

    setSalvando(false);
    toast("Barbearia atualizada com sucesso.", "success");
    invalidar();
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
