"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Shield, FileText, CircleCheck, KeyRound } from "lucide-react";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import DetailModal from "@/app/components/DetailModal";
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

  function descricaoPermissao(permissionId: string, fallbackKey: string) {
    const key = catalog.find((p) => p.id === permissionId)?.key ?? fallbackKey;
    return labelPermissao(key, fallbackKey);
  }

  return (
    <>
      <Table headers={["Perfil", "Descrição", "Permissões", "Status"]}>
        {profiles.map((profile) => (
          <TableRow key={profile.id} onClick={() => setSelected(profile)}>
            <td className="px-5 py-4 font-medium text-foreground">{profile.role}</td>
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
        <DetailModal
          title="Perfil"
          titleIcon={Shield}
          onClose={() => setSelected(null)}
          fields={[
            { label: "Perfil", value: selected.role, icon: Shield },
            { label: "Descrição", value: selected.description, icon: FileText },
            {
              label: "Status",
              value: (
                <Badge variant={selected.deactivatedAt ? "danger" : "success"}>
                  {selected.deactivatedAt ? "Desativado" : "Ativo"}
                </Badge>
              ),
              icon: CircleCheck,
            },
            {
              label: "Permissões",
              value:
                selected.profilePermissions.length > 0 ? (
                  <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {selected.profilePermissions.map((p) => (
                      <Badge key={p.permission.id} variant="neutral">
                        {descricaoPermissao(p.permission.id, p.permission.key)}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  "Nenhuma"
                ),
              icon: KeyRound,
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
