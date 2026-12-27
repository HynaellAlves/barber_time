"use client";

import Pill from "@/app/components/Pill";
import { labelPermissao } from "@/app/lib/permissionLabels";

type Permission = {
  id: string;
  key: string;
  description: string;
};

export default function EditPermissionsFields({
  catalog,
  marcadas,
  onAlternar,
}: {
  catalog: Permission[];
  marcadas: Set<string>;
  onAlternar: (permissionId: string) => void;
}) {
  return (
    <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
      {catalog.map((permission) => (
        <Pill
          key={permission.id}
          variante="quadrada"
          label={labelPermissao(permission.key, permission.description)}
          checked={marcadas.has(permission.id)}
          onChange={() => onAlternar(permission.id)}
        />
      ))}
    </div>
  );
}
