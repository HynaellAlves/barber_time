"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import Badge from "@/app/components/Badge";
import UserDetailModal from "./UserDetailModal";

type Barbershop = {
  id: string;
  name: string;
};

type Profile = {
  code: string;
  name: string;
  description: string;
};

type User = {
  id: string;
  name: string;
  role: string;
  deactivatedAt: string | null;
  credential: { email: string };
  barbershopId: string | null;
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

  return (
    <>
      <Table headers={["Nome", "E-mail", "Cargo"]}>
        {users.map((u) => {
          const profile = profiles.find((p) => p.code === u.role);
          return (
            <TableRow key={u.id} onClick={() => setSelected(u)}>
              <td className="px-5 py-4 font-medium text-foreground">{u.name}</td>
              <td className="px-5 py-4 text-muted-foreground">{u.credential.email}</td>
              <td className="px-5 py-4">
                <div className="flex items-center gap-2">
                  <Badge variant={u.role === "ADMIN" ? "info" : "neutral"}>
                    {profile ? profile.name : u.role}
                  </Badge>
                  {u.deactivatedAt && <Badge variant="danger">Desativado</Badge>}
                </div>
              </td>
            </TableRow>
          );
        })}
        {users.length === 0 && (
          <tr>
            <td colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum usuário cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <UserDetailModal
          user={selected}
          barbershops={barbershops}
          profiles={profiles}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
