"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";

export default function CriarBarbeariaForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);

  async function criarBarbearia(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCriando(true);

    const res = await fetch("/api/barbearias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const mensagem = body?.message ?? "Erro ao criar barbearia.";
      setErro(mensagem);
      toast(mensagem, "error");
      setCriando(false);
      return;
    }

    setNome("");
    setCriando(false);
    toast("Barbearia criada com sucesso.", "success");
    router.refresh();
  }

  return (
    <>
      <form onSubmit={criarBarbearia} className="flex gap-2">
        <input
          className="flex-1 rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-foreground placeholder-muted-foreground outline-none focus:border-brand"
          placeholder="Nome da barbearia"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
        />
        <Button type="submit" carregando={criando}>
          Criar
        </Button>
      </form>
      {erro && <p className="text-sm text-red-500">{erro}</p>}
    </>
  );
}
