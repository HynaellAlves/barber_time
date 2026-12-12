"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CriarBarbeariaForm() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");

  async function criarBarbearia(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    const res = await fetch("/api/barbearias", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setErro(body?.message ?? "Erro ao criar barbearia.");
      return;
    }

    setNome("");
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
        <button
          type="submit"
          className="cursor-pointer rounded-md bg-brand px-4 py-2 text-sm font-semibold text-surface hover:bg-brand-light"
        >
          Criar
        </button>
      </form>
      {erro && <p className="text-sm text-red-500">{erro}</p>}
    </>
  );
}
