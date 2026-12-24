import { expect, vi } from 'vitest';

/** Tx mock mínimo: cobre o `tx.raw.sql(...).returnsRow().build()` + `tx.query(plan)` usados por setSessionVar. */
export function criarTxMock() {
  const query = vi.fn().mockResolvedValue(undefined);
  const tx = {
    raw: {
      sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({
        returnsRow: () => ({ build: () => ({ strings, values }) }),
      }),
    },
    query,
  };
  return { tx, query };
}

/** `db.transaction` mock que roda o callback com o tx dado (ou um novo, se omitido). */
export function criarDbTransactionMock(tx: unknown = criarTxMock().tx) {
  return vi.fn().mockImplementation((fn: (tx: unknown) => unknown) => fn(tx));
}

/** Confere que `query` foi chamado com o plano de `SELECT set_config(name, value, true)`. */
export function expectSessionVar(query: ReturnType<typeof vi.fn>, name: string, value: string) {
  expect(query).toHaveBeenCalledWith(
    expect.objectContaining({
      strings: expect.arrayContaining([expect.stringContaining(`set_config('${name}', `)]),
      values: [value],
    }),
  );
}
