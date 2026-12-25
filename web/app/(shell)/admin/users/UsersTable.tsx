"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import { UserActionButtons, UserEditForm } from "./UserActions";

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

export default function UsersTable({
  users,
  barbershops,
  profiles,
}: {
  users: User[];
  barbershops: Barbershop[];
  profiles: Profile[];
}) {
  const [selected, setSelected] = useState<User | null>(null);

  function barbershopName(u: User) {
    return u.barbershopUsers.length > 0
      ? barbershops.find((b) => b.id === u.barbershopUsers[0].barbershopId)?.name
      : "—";
  }

  return (
    <>
      <Table headers={["Nome", "E-mail", "Cargo"]}>
        {users.map((u) => (
          <TableRow key={u.id} onClick={() => setSelected(u)}>
            <td className="px-5 py-4 font-medium text-foreground">{u.name}</td>
            <td className="px-5 py-4 text-muted-foreground">{u.credential.email}</td>
            <td className="px-5 py-4">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    u.role === "ADMIN"
                      ? "bg-brand/15 text-brand"
                      : "bg-muted-bg text-muted-foreground"
                  }`}
                >
                  {u.role}
                </span>
                {u.deactivatedAt && (
                  <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-500">
                    Desativado
                  </span>
                )}
              </div>
            </td>
          </TableRow>
        ))}
        {users.length === 0 && (
          <tr>
            <td colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum usuário cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <DetailModal
          title={selected.name}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Nome", value: selected.name },
            { label: "E-mail", value: selected.credential.email },
            { label: "Cargo", value: selected.role },
            { label: "Barbearia", value: barbershopName(selected) },
            { label: "Status", value: selected.deactivatedAt ? "Desativado" : "Ativo" },
          ]}
          actions={(enterEdit) => (
            <UserActionButtons
              user={selected}
              onEdit={enterEdit}
              onClose={() => setSelected(null)}
            />
          )}
          editContent={(exitEdit) => (
            <UserEditForm
              user={selected}
              barbershops={barbershops}
              profiles={profiles}
              onSaved={exitEdit}
              onCancel={exitEdit}
            />
          )}
        />
      )}
    </>
  );
}
