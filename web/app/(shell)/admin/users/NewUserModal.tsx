"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check, User, Shield, Mail, KeyRound, Store } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { InputTexto, InputSelect, InputEmail, InputSenha } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";

type Barbershop = {
  id: string;
  name: string;
};

type Profile = {
  code: string;
  name: string;
  description: string;
};

export default function NewUserModal({
  barbershops,
  profiles,
}: {
  barbershops: Barbershop[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);

  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userBarbershopId, setUserBarbershopId] = useState("");
  const [userError, setUserError] = useState("");
  const [creating, setCreating] = useState(false);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setUserError("");
    setCreating(true);

    const res = await apiFetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: userName,
        role: userRole,
        email: userEmail,
        password: userPassword,
        ...(userRole === "BARBER" ? { barbershopId: userBarbershopId } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao criar usuário.";
      setUserError(message);
      toast(message, "error");
      setCreating(false);
      return;
    }

    setUserName("");
    setUserRole("");
    setUserEmail("");
    setUserPassword("");
    setUserBarbershopId("");
    setCreating(false);
    setShowForm(false);
    toast("Usuário criado com sucesso.", "success");
    router.refresh();
  }

  return (
    <>
      <Button icon={Plus} onClick={() => setShowForm(true)} className="w-full sm:w-auto">
        Novo usuário
      </Button>

      {showForm && (
        <Modal variante="criacao" onClose={() => setShowForm(false)}>
          <Modal.Cabecalho title="Novo usuário" />

          <form onSubmit={createUser} className="contents">
            <Modal.Corpo>
              <InputTexto
                label="Nome"
                placeholder="Nome completo"
                value={userName}
                onChange={setUserName}
                icon={User}
                required
              />

              <InputSelect
                label="Cargo"
                placeholder="Selecione o cargo"
                value={userRole}
                onChange={setUserRole}
                opcoes={profiles.map((p) => ({ value: p.code, label: p.name }))}
                icon={Shield}
                required
              />

              <InputEmail
                label="E-mail"
                placeholder="voce@email.com"
                value={userEmail}
                onChange={setUserEmail}
                icon={Mail}
                required
              />

              <InputSenha
                label="Senha"
                placeholder="Crie uma senha"
                value={userPassword}
                onChange={setUserPassword}
                icon={KeyRound}
                required
              />

              {userRole === "BARBER" && (
                <InputSelect
                  label="Barbearia"
                  placeholder="Selecione a barbearia"
                  value={userBarbershopId}
                  onChange={setUserBarbershopId}
                  opcoes={barbershops.map((b) => ({ value: b.id, label: b.name }))}
                  icon={Store}
                  required
                />
              )}

              {userError && <Modal.Avisos tipo="error">{userError}</Modal.Avisos>}
            </Modal.Corpo>

            <Modal.Rodape>
              <Button type="submit" icon={Check} loading={creating} className="w-full py-2.5">
                Criar usuário
              </Button>
            </Modal.Rodape>
          </form>
        </Modal>
      )}
    </>
  );
}
