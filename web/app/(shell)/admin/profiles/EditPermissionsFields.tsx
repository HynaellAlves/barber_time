"use client";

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
    <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
      {catalog.map((permission) => (
        <label
          key={permission.id}
          className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted-bg"
        >
          <input
            type="checkbox"
            className="mt-0.5 accent-brand"
            checked={marcadas.has(permission.id)}
            onChange={() => onAlternar(permission.id)}
          />
          <span className="flex flex-col">
            <span className="text-sm font-medium text-foreground">
              {labelPermissao(permission.key, permission.description)}
            </span>
          </span>
        </label>
      ))}
    </div>
  );
}
