"use client";

import { useState } from "react";
import { X, Check } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";
import { labelPermissao } from "@/app/lib/permissionLabels";

type Permission = {
  id: string;
  key: string;
  description: string;
};

type Perfil = {
  id: string;
  role: string;
  profilePermissions: { permission: { id: string; key: string } }[];
};

export default function EditPermissionsFields({
  profile,
  catalog,
  onSalvo,
  onCancelar,
}: {
  profile: Perfil;
  catalog: Permission[];
  onSalvo: () => void;
  onCancelar: () => void;
}) {
  const { toast } = useToast();
  const originais = new Set(profile.profilePermissions.map((p) => p.permission.id));
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(originais));
  const [salvando, setSalvando] = useState(false);

  function alternar(permissionId: string) {
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (novo.has(permissionId)) {
        novo.delete(permissionId);
      } else {
        novo.add(permissionId);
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
        ...adicionadas.map((permissionId) =>
          apiFetch(`/api/profiles/${profile.id}/permissions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ permissionId }),
          }),
        ),
        ...removidas.map((permissionId) =>
          apiFetch(`/api/profiles/${profile.id}/permissions/${permissionId}`, {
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
        {catalog.map((permission) => (
          <label
            key={permission.id}
            className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted-bg"
          >
            <input
              type="checkbox"
              className="mt-0.5 accent-brand"
              checked={marcadas.has(permission.id)}
              onChange={() => alternar(permission.id)}
            />
            <span className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                {labelPermissao(permission.key, permission.description)}
              </span>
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
        <Button icon={Check} onClick={salvar} loading={salvando}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
