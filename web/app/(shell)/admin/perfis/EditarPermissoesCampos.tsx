"use client";

import { useState } from "react";
import { X, Check } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";

type Permissao = {
  id: string;
  chave: string;
  descricao: string;
};

type Perfil = {
  id: string;
  role: string;
  permissoes: { permissao: { id: string; chave: string } }[];
};

export default function EditarPermissoesCampos({
  perfil,
  catalogo,
  onSalvo,
  onCancelar,
}: {
  perfil: Perfil;
  catalogo: Permissao[];
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const { toast } = useToast();
  const originais = new Set(perfil.permissoes.map((p) => p.permissao.id));
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(originais));
  const [salvando, setSalvando] = useState(false);

  function alternar(permissaoId: string) {
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(permissaoId)) {
        novo.delete(permissaoId);
      } else {
        novo.add(permissaoId);
      }
      return novo;
    });
  }

  async function salvar() {
    setSalvando(true);

    const adicionadas = [...marcadas].filter((id) => !originais.has(id));
    const removidas = [...originais].filter((id) => !marcadas.has(id));

    try {
      const resultados = await Promise.all([
        ...adicionadas.map((permissaoId) =>
          apiFetch(`/api/perfis/${perfil.id}/permissoes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ permissaoId }),
          }),
        ),
        ...removidas.map((permissaoId) =>
          apiFetch(`/api/perfis/${perfil.id}/permissoes/${permissaoId}`, {
            method: "DELETE",
          }),
        ),
      ]);

      if (resultados.some((res) => !res.ok)) {
        throw new Error();
      }

      toast("Permissões do perfil atualizadas com sucesso.", "success");
      onSalvo();
    } catch {
      toast("Erro ao atualizar permissões do perfil.", "error");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {catalogo.map((permissao) => (
          <label
            key={permissao.id}
            className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted-bg"
          >
            <input
              type="checkbox"
              className="mt-0.5 accent-brand"
              checked={marcadas.has(permissao.id)}
              onChange={() => alternar(permissao.id)}
            />
            <span className="flex flex-col">
              <span className="text-sm font-medium text-foreground">{permissao.chave}</span>
              <span className="text-xs text-muted-foreground">{permissao.descricao}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button
          variant="ghost"
          icon={X}
          onClick={onCancelar}
          disabled={salvando}
          className="font-semibold"
        >
          Cancelar
        </Button>
        <Button icon={Check} onClick={salvar} carregando={salvando}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
