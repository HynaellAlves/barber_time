"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
import Button from "@/app/components/Button";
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

export default function ProfilesTable({
  profiles,
  catalog,
}: {
  profiles: Perfil[];
  catalog: Permission[];
}) {
  const me = useMe();
  const router = useRouter();
  const [selected, setSelected] = useState<Perfil | null>(null);

  const podeEditar = me?.permissions.includes("profiles.edit") ?? false;

  return (
    <>
      <Table headers={["Perfil", "Descrição", "Permissões", "Status"]}>
        {profiles.map((profile) => (
          <TableRow key={profile.id} onClick={() => setSelected(profile)}>
            <td className="px-5 py-4 font-medium text-foreground">{profile.role}</td>
            <td className="px-5 py-4 text-muted-foreground">{profile.description}</td>
            <td className="px-5 py-4 text-muted-foreground">{profile.profilePermissions.length}</td>
            <td className="px-5 py-4">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  profile.deactivatedAt ? "bg-red-500/15 text-red-500" : "bg-brand/15 text-brand"
                }`}
              >
                {profile.deactivatedAt ? "Desativado" : "Ativo"}
              </span>
            </td>
          </TableRow>
        ))}
        {profiles.length === 0 && (
          <tr>
            <td colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
              Nenhum profile cadastrado ainda.
            </td>
          </tr>
        )}
      </Table>

      {selected && (
        <DetailModal
          title={selected.role}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Perfil", value: selected.role },
            { label: "Descrição", value: selected.description },
            { label: "Status", value: selected.deactivatedAt ? "Desativado" : "Ativo" },
            {
              label: "Permissões",
              value:
                selected.profilePermissions.length > 0
                  ? selected.profilePermissions.map((p) => p.permission.key).join(", ")
                  : "Nenhuma",
            },
          ]}
          actions={(enterEdit) =>
            podeEditar && (
              <Button variant="ghost" icon={Pencil} onClick={enterEdit}>
                Editar permissões
              </Button>
            )
          }
          editContent={(exitEdit) => (
            <EditPermissionsFields
              profile={selected}
              catalog={catalog}
              onSalvo={() => {
                setSelected(null);
                router.refresh();
              }}
              onCancelar={exitEdit}
            />
          )}
        />
      )}
    </>
  );
}
