import type { PrismaService } from './prisma.service.js';
import type { Tx } from './types.js';

const CHAVE_VALIDA = /^[a-z]+\.[a-z]+$/;
const NOME_VALIDO = /^[a-z]+\.[a-z_]+$/;

const SET_CONFIG_SPEC = { v: { codecId: 'pg/text@1', nullable: true } } as const;

/**
 * SET LOCAL não aceita bind de parâmetro no protocolo do Postgres (confirmado
 * empiricamente: "syntax error at or near $1" ao tentar
 * `tx.raw.sql\`SET LOCAL app.x = ${valor}\``), então usamos
 * `SELECT set_config(nome, valor, true)`, que aceita o valor como parâmetro
 * normal. O nome da variável não pode ser bindado como o valor (não há
 * sintaxe de identificador dinâmico aqui), por isso fica no texto literal do
 * SQL de cada branch — daí o switch fechado sobre os nomes conhecidos, com
 * NOME_VALIDO como checagem extra antes dele.
 */
function buildSetConfigPlan(tx: Tx, name: string, value: string) {
  switch (name) {
    case 'app.permissions':
      return tx.raw.sql`SELECT set_config('app.permissions', ${value}, true) AS v`
        .returnsRow(SET_CONFIG_SPEC)
        .build();
    case 'app.user_id':
      return tx.raw.sql`SELECT set_config('app.user_id', ${value}, true) AS v`
        .returnsRow(SET_CONFIG_SPEC)
        .build();
    case 'app.public_booking':
      return tx.raw.sql`SELECT set_config('app.public_booking', ${value}, true) AS v`
        .returnsRow(SET_CONFIG_SPEC)
        .build();
    case 'app.lookup_code':
      return tx.raw.sql`SELECT set_config('app.lookup_code', ${value}, true) AS v`
        .returnsRow(SET_CONFIG_SPEC)
        .build();
    default:
      throw new Error(`Nome inválido para variável de sessão: ${name}.`);
  }
}

/**
 * Seta uma variável de sessão via set_config(), pra que policies de RLS
 * consigam ler o valor através de current_setting(). Primitivo de baixo
 * nível: não sabe o que é "permissão" ou "usuário", só valida e seta.
 */
export async function setSessionVar(tx: Tx, name: string, value: string): Promise<void> {
  if (!NOME_VALIDO.test(name)) {
    throw new Error(`Nome inválido para variável de sessão: ${name}.`);
  }
  await tx.query(buildSetConfigPlan(tx, name, value));
}

/**
 * Abre uma transação e seta `app.permissions` via setSessionVar, pra que as
 * policies de RLS consigam checar a permissão da sessão atual.
 */
export function withPermissions<T>(
  prisma: PrismaService,
  permissions: string[],
  fn: (tx: Tx) => PromiseLike<T>,
): Promise<T> {
  const lista = permissions.filter((p) => CHAVE_VALIDA.test(p)).join(',');

  return prisma.db.transaction(async (tx) => {
    await setSessionVar(tx, 'app.permissions', lista);
    return fn(tx);
  });
}
