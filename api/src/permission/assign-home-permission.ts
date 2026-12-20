import type { Prisma } from '../generated/prisma/client.js';

const HOME_PERMISSION_BY_ROLE: Record<string, string> = {
  ADMIN: 'home.admin',
  BARBER: 'home.barber',
};

/**
 * Garante que o profile de um dado role tenha a permissão home.* certa
 * (home.admin / home.barber), usada só pelo frontend para decidir o destino
 * pós-login. Não-op para roles sem destino mapeado.
 */
export async function assignHomePermission(
  tx: Prisma.TransactionClient,
  profileId: string,
  role: string,
): Promise<void> {
  const homeKey = HOME_PERMISSION_BY_ROLE[role];
  if (!homeKey) return;

  const homePermission = await tx.permission.findUniqueOrThrow({ where: { key: homeKey } });
  await tx.profilePermission.upsert({
    where: { profileId_permissionId: { profileId, permissionId: homePermission.id } },
    update: { deletedAt: null },
    create: { profileId, permissionId: homePermission.id },
  });
}
