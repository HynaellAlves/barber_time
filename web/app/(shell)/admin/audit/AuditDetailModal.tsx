"use client";

import { Clock, Mail, Database, Hash, Zap, Code2, History } from "lucide-react";
import Modal from "@/app/components/Modal";
import Badge from "@/app/components/Badge";
import { formatDate, actionVariant, type AuditRecord } from "./AuditTable";

export default function AuditDetailModal({
  record,
  onClose,
}: {
  record: AuditRecord;
  onClose: () => void;
}) {
  return (
    <Modal variante="detalhe" onClose={onClose}>
      <Modal.Cabecalho title="Registro de auditoria" icon={History} />
      <Modal.Corpo>
        <Modal.Colunas>
          <Modal.Secao label="Id da entidade" icon={Hash}>
            {record.entityId}
          </Modal.Secao>
          <Modal.Secao label="Entidade" icon={Database}>
            {record.entity}
          </Modal.Secao>
          <Modal.Secao label="Usuário" icon={Mail}>
            {record.userEmail}
          </Modal.Secao>
          <Modal.Secao label="Data/Hora" icon={Clock}>
            {formatDate(record.createdAt)}
          </Modal.Secao>
          <div className="col-span-2">
            <Modal.Secao label="Ação" icon={Zap}>
              <Badge variant={actionVariant(record.action)}>{record.action}</Badge>
            </Modal.Secao>
          </div>
          <div className="col-span-2">
            <Modal.Secao label="Dados" icon={Code2}>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted-bg p-3 text-xs">
                {JSON.stringify(record.payload, null, 2)}
              </pre>
            </Modal.Secao>
          </div>
        </Modal.Colunas>
      </Modal.Corpo>
    </Modal>
  );
}
