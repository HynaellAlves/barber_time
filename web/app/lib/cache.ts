export const CACHE_TTL_MS = 5 * 60 * 1000;

export function estaExpirado(atualizadoEm: string | null): boolean {
  if (!atualizadoEm) return true;
  return Date.now() - new Date(atualizadoEm).getTime() > CACHE_TTL_MS;
}
