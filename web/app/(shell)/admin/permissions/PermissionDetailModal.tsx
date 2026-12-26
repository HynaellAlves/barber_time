"use client";

import { KeyRound, FileText } from "lucide-react";
import Modal from "@/app/components/Modal";
import { labelPermissao } from "@/app/lib/permissionLabels";

type Permission = {
  id: string;
  key: string;
  description: string;
};

export default function PermissionDetailModal({
  permission,
  onClose,
}: {
  permission: Permission;
  onClose: () => void;
}) {
  return (
    <Modal variante="detalhe" onClose={onClose}>
      <Modal.Cabecalho title="Permissão" icon={KeyRound} />
      <Modal.Corpo>
        <Modal.Colunas>
          <Modal.Secao label="Chave" icon={KeyRound}>
            {permission.key}
          </Modal.Secao>
          <Modal.Secao label="Descrição" icon={FileText}>
            {labelPermissao(permission.key, permission.description)}
          </Modal.Secao>
        </Modal.Colunas>
      </Modal.Corpo>
    </Modal>
  );
}
