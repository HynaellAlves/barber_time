"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User as UserIcon, Mail, Shield, Store, CircleCheck, X, Check } from "lucide-react";
import Modal from "@/app/components/Modal";
import Badge from "@/app/components/Badge";
import Button from "@/app/components/Button";
import { InputTexto, InputEmail, InputSelect } from "@/app/components/Input";
import { useToast } from "@/app/components/ToastProvider";
import { apiFetch } from "@/app/lib/apiFetch";
import { UserActionButtons } from "./UserActions";

type Barbershop = {
  id: string;
  name: string;
};

type Profile = {
  role: string;
  description: string;
};

type User = {
  id: string;
  name: string;
  role: string;
  deactivatedAt: string | null;
  credential: { email: string };
  barbershopUsers: { barbershopId: string }[];
};

export default function UserDetailModal({
  user,
  barbershops,
  profiles,
  onClose,
}: {
  user: User;
  barbershops: Barbershop[];
  profiles: Profile[];
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.credential.email);
  const [role, setRole] = useState(user.role);
  const [barbershopId, setBarbershopId] = useState(user.barbershopUsers[0]?.barbershopId ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function barbershopName() {
    return user.barbershopUsers.length > 0
      ? barbershops.find((b) => b.id === user.barbershopUsers[0].barbershopId)?.name
      : "—";
  }

  function cancelarEdicao() {
    setName(user.name);
    setEmail(user.credential.email);
    setRole(user.role);
    setBarbershopId(user.barbershopUsers[0]?.barbershopId ?? "");
    setError("");
    setEditing(false);
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await apiFetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        role,
        ...(role === "BARBER" ? { barbershopId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar usuário.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Usuário atualizado com sucesso.", "success");
    router.refresh();
    setEditing(false);
  }

  const roleOptions = [
    ...(!profiles.some((p) => p.role === user.role)
      ? [{ value: user.role, label: user.role }]
      : []),
    ...profiles.map((p) => ({ value: p.role, label: p.description })),
  ];

  return (
    <Modal variante={editing ? "editContent" : "detalhe"} onClose={onClose}>
      <Modal.Cabecalho title="Usuário" icon={UserIcon} />

      <form onSubmit={salvar} className="contents">
        <Modal.Corpo>
          <Modal.Colunas empilhar={editing}>
            <InputTexto label="Nome" value={name} onChange={setName} required />

            {editing ? (
              <InputSelect
                label="Cargo"
                value={role}
                onChange={setRole}
                opcoes={roleOptions}
                required
              />
            ) : (
              <Modal.Secao label="Cargo" icon={Shield}>
                <Badge variant={user.role === "ADMIN" ? "info" : "neutral"}>{user.role}</Badge>
              </Modal.Secao>
            )}

            <InputEmail label="E-mail" value={email} onChange={setEmail} required />

            {!editing && (
              <Modal.Secao label="Status" icon={CircleCheck}>
                <Badge variant={user.deactivatedAt ? "danger" : "success"}>
                  {user.deactivatedAt ? "Desativado" : "Ativo"}
                </Badge>
              </Modal.Secao>
            )}

            {(editing ? role : user.role) === "BARBER" && (
              <div className="col-span-2">
                <InputSelect
                  label="Barbearia"
                  placeholder="Selecione a barbearia"
                  value={barbershopId}
                  onChange={setBarbershopId}
                  opcoes={barbershops.map((b) => ({ value: b.id, label: b.name }))}
                  required
                />
              </div>
            )}

            {!editing && user.role !== "ADMIN" && (
              <div className="col-span-2">
                <Modal.Secao label="Barbearia" icon={Store}>
                  {barbershopName()}
                </Modal.Secao>
              </div>
            )}
          </Modal.Colunas>

          {editing && error && <p className="text-sm text-red-500">{error}</p>}
        </Modal.Corpo>

        <Modal.Rodape>
          {editing ? (
            <>
              <Button
                type="button"
                variant="ghost"
                icon={X}
                onClick={cancelarEdicao}
                disabled={saving}
                className="font-semibold"
              >
                Cancelar
              </Button>
              <Button type="submit" icon={Check} loading={saving}>
                Salvar
              </Button>
            </>
          ) : (
            <UserActionButtons user={user} onEdit={() => setEditing(true)} onClose={onClose} />
          )}
        </Modal.Rodape>
      </form>
    </Modal>
  );
}
