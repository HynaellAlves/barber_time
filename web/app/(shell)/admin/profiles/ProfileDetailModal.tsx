"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Shield, FileText, CircleCheck, KeyRound } from "lucide-react";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import Badge from "@/app/components/Badge";
import { labelPermissao } from "@/app/lib/permissionLabels";
import EditPermissionsFields from "./EditPermissionsFields";
import { useMe } from "@/app/(shell)/contexts/MeContext";

type Perfil = {
  id: string;
  role: string;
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
  const [editing, setEditing] = useState(false);

  const podeEditar = me?.permissions.includes("profiles.edit") ?? false;

  function descricaoPermissao(permissionId: string, fallbackKey: string) {
    const key = catalog.find((p) => p.id === permissionId)?.key ?? fallbackKey;
    return labelPermissao(key, fallbackKey);
  }

  return (
    <Modal variante={editing ? "editContent" : "detalhe"} onClose={onClose}>
      <Modal.Cabecalho title="Perfil" icon={Shield} />

      {editing ? (
        <Modal.Corpo>
          <EditPermissionsFields
            profile={profile}
            catalog={catalog}
            onSalvo={() => {
              onClose();
              router.refresh();
            }}
            onCancelar={() => setEditing(false)}
          />
        </Modal.Corpo>
      ) : (
        <>
          <Modal.Corpo>
            <Modal.Secao label="Perfil" icon={Shield}>
              {profile.role}
            </Modal.Secao>
            <Modal.Secao label="Descrição" icon={FileText}>
              {profile.description}
            </Modal.Secao>
            <Modal.Secao label="Status" icon={CircleCheck}>
              <Badge variant={profile.deactivatedAt ? "danger" : "success"}>
                {profile.deactivatedAt ? "Desativado" : "Ativo"}
              </Badge>
            </Modal.Secao>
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
