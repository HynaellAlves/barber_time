import type { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from './prisma.service.js';

const CHAVE_VALIDA = /^[a-z]+\.[a-z]+$/;
const VALOR_SESSAO_VALIDO = /^[a-zA-Z0-9_.,-]*$/;

/**
 * Seta uma variável de sessão via SET LOCAL, pra que policies de RLS consigam
 * ler o valor através de current_setting(). SET LOCAL não aceita bind de
 * parâmetro no protocolo do Postgres, então o valor é interpolado direto na
 * string — por isso a validação contra VALOR_SESSAO_VALIDO antes de montar o
 * comando. Primitivo de baixo nível: não sabe o que é "permissão" ou
 * "usuário", só valida e seta.
 */
export async function setSessionVar(
  tx: Prisma.TransactionClient,
  name: string,
  value: string,
): Promise<void> {
  if (!VALOR_SESSAO_VALIDO.test(value)) {
    throw new Error(`Valor inválido para a variável de sessão ${name}.`);
  }
  await tx.$executeRawUnsafe(`SET LOCAL ${name} = '${value}'`);
}

/**
 * Abre uma transação e seta `app.permissions` via setSessionVar, pra que as
 * policies de RLS consigam checar a permissão da sessão atual.
 */
export function withPermissions<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const lista = permissions.filter((p) => CHAVE_VALIDA.test(p)).join(',');

  return prisma.$transaction(async (tx) => {
    await setSessionVar(tx, 'app.permissions', lista);
    return fn(tx);
  });
}
