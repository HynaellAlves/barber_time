"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, UserPlus, Check } from "lucide-react";
import { useToast } from "@/app/components/ToastProvider";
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-border-subtle bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
                <UserPlus size={20} className="text-brand" />
                Novo usuário
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createUser} className="flex flex-col gap-4">
              <InputTexto
                label="Nome"
                placeholder="Nome completo"
                value={userName}
                onChange={setUserName}
                required
              />

              <InputSelect
                label="Cargo"
                placeholder="Selecione o cargo"
                value={userRole}
                onChange={setUserRole}
                opcoes={profiles.map((p) => ({ value: p.code, label: p.name }))}
                required
              />

              <InputEmail
                label="E-mail"
                placeholder="voce@email.com"
                value={userEmail}
                onChange={setUserEmail}
                required
              />

              <InputSenha
                label="Senha"
                placeholder="Crie uma senha"
                value={userPassword}
                onChange={setUserPassword}
                required
              />

              {userRole === "BARBER" && (
                <InputSelect
                  label="Barbearia"
                  placeholder="Selecione a barbearia"
                  value={userBarbershopId}
                  onChange={setUserBarbershopId}
                  opcoes={barbershops.map((b) => ({ value: b.id, label: b.name }))}
                  required
                />
              )}

              {userError && <p className="text-sm text-red-500">{userError}</p>}

              <Button type="submit" icon={Check} loading={creating} className="mt-1 w-full py-2.5">
                Criar usuário
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
