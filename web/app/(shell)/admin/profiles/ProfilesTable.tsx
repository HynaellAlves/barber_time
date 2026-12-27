"use client";

import { useState } from "react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import Badge from "@/app/components/Badge";
import ProfileDetailModal from "./ProfileDetailModal";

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

export default function ProfilesTable({
  profiles,
  catalog,
}: {
  profiles: Perfil[];
  catalog: Permission[];
}) {
  const [selected, setSelected] = useState<Perfil | null>(null);

  return (
    <>
      <Table headers={["Perfil", "Descrição", "Permissões", "Status"]}>
        {profiles.map((profile) => (
          <TableRow key={profile.id} onClick={() => setSelected(profile)}>
            <td className="px-5 py-4 font-medium text-foreground">{profile.name}</td>
            <td className="px-5 py-4 text-muted-foreground">{profile.description}</td>
            <td className="px-5 py-4 text-muted-foreground">{profile.profilePermissions.length}</td>
            <td className="px-5 py-4">
              <Badge variant={profile.deactivatedAt ? "danger" : "success"}>
                {profile.deactivatedAt ? "Desativado" : "Ativo"}
              </Badge>
            </td>
          </TableRow>
        ))}
        {profiles.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum perfil cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <ProfileDetailModal
          profile={selected}
          catalog={catalog}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
