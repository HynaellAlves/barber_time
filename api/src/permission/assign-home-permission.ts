import type { Tx } from '../prisma/types.js';

const HOME_PERMISSION_BY_ROLE: Record<string, string> = {
  ADMIN: 'home.admin',
  BARBER: 'home.barber',
};

/**
 * Garante que o profile de um dado role tenha a permissão home.* certa
 * (home.admin / home.barber), usada só pelo frontend para decidir o destino
 * pós-login. Não-op para roles sem destino mapeado.
 */
export async function assignHomePermission(tx: Tx, profileId: string, role: string): Promise<void> {
  const homeKey = HOME_PERMISSION_BY_ROLE[role];
  if (!homeKey) return;

  const homePermission = await tx.orm.public.Permission.where({ key: homeKey }).firstOrThrow();
  await tx.orm.public.ProfilePermission.upsert({
    create: { profileId, permissionId: homePermission.id },
    update: { deletedAt: null },
    conflictOn: ['profileId', 'permissionId'],
  });
}
