"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Shield, FileText, CircleCheck, KeyRound, Code, X, Check } from "lucide-react";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import Badge from "@/app/components/Badge";
import { useToast } from "@/app/components/ToastProvider";
import { apiFetch } from "@/app/lib/apiFetch";
import { labelPermissao } from "@/app/lib/permissionLabels";
import EditPermissionsFields from "./EditPermissionsFields";
import { useMe } from "@/app/(shell)/contexts/MeContext";

type Perfil = {
  id: string;
  code: string;
  name: string;
  description: string;
  deactivatedAt: string | null;
  profilePermissions: { permission: { id: string; key: string } }[];
};

type Permission = {
  id: string;
  key: string;
  description: string;
};

export default function ProfileDetailModal({
  profile,
  catalog,
  onClose,
}: {
  profile: Perfil;
  catalog: Permission[];
  onClose: () => void;
}) {
  const me = useMe();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const originais = new Set(profile.profilePermissions.map((p) => p.permission.id));
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(originais));
  const [salvando, setSalvando] = useState(false);

  const podeEditar = me?.permissions.includes("profiles.edit") ?? false;

  function descricaoPermissao(permissionId: string, fallbackKey: string) {
    const key = catalog.find((p) => p.id === permissionId)?.key ?? fallbackKey;
    return labelPermissao(key, fallbackKey);
  }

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

  function cancelarEdicao() {
    setMarcadas(new Set(originais));
    setEditing(false);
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
      onClose();
      router.refresh();
    } catch {
      toast("Erro ao atualizar permissões do perfil.", "error");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal variante={editing ? "editContent" : "detalhe"} tamanho="xlarga" onClose={onClose}>
      <Modal.Cabecalho title="Perfil" icon={Shield} />

      {editing ? (
        <>
          <Modal.Corpo>
            <EditPermissionsFields catalog={catalog} marcadas={marcadas} onAlternar={alternar} />
          </Modal.Corpo>
          <Modal.Rodape>
            <Button
              variant="ghost"
              icon={X}
              onClick={cancelarEdicao}
              disabled={salvando}
              className="font-semibold"
            >
              Cancelar
            </Button>
            <Button icon={Check} onClick={salvar} loading={salvando}>
              Salvar
            </Button>
          </Modal.Rodape>
        </>
      ) : (
        <>
          <Modal.Corpo>
            <Modal.Colunas>
              <Modal.Secao label="Perfil" icon={Shield}>
                {profile.name}
              </Modal.Secao>
              <Modal.Secao label="Código" icon={Code}>
                {profile.code}
              </Modal.Secao>
              <div className="col-span-2">
                <Modal.Secao label="Status" icon={CircleCheck}>
                  <Badge variant={profile.deactivatedAt ? "danger" : "success"}>
                    {profile.deactivatedAt ? "Desativado" : "Ativo"}
                  </Badge>
                </Modal.Secao>
              </div>
              <div className="col-span-2">
                <Modal.Secao label="Descrição" icon={FileText}>
                  {profile.description}
                </Modal.Secao>
              </div>
              <div className="col-span-2">
                <Modal.Secao label="Permissões" icon={KeyRound}>
                  {profile.profilePermissions.length > 0 ? (
                    <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1">
                      {profile.profilePermissions.map((p) => (
                        <Badge key={p.permission.id} variant="neutral">
                          {descricaoPermissao(p.permission.id, p.permission.key)}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    "Nenhuma"
                  )}
                </Modal.Secao>
              </div>
            </Modal.Colunas>
          </Modal.Corpo>

          {podeEditar && (
            <Modal.Rodape>
              <Button variant="ghost" icon={Pencil} onClick={() => setEditing(true)}>
                Editar permissões
              </Button>
            </Modal.Rodape>
          )}
        </>
      )}
    </Modal>
  );
}
