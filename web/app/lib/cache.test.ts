import { describe, expect, it } from "vitest";
import { CACHE_TTL_MS, estaExpirado } from "./cache";

describe("estaExpirado", () => {
  it("retorna true quando atualizadoEm e null", () => {
    expect(estaExpirado(null)).toBe(true);
  });

  it("retorna false para um timestamp recente (agora)", () => {
    expect(estaExpirado(new Date().toISOString())).toBe(false);
  });

  it("retorna true para um timestamp com mais de 5min", () => {
    const antigo = new Date(Date.now() - CACHE_TTL_MS - 1).toISOString();
    expect(estaExpirado(antigo)).toBe(true);
  });

  it("retorna false para um timestamp a 4min59s (ainda dentro do TTL)", () => {
    const quaseExpirado = new Date(Date.now() - (CACHE_TTL_MS - 1000)).toISOString();
    expect(estaExpirado(quaseExpirado)).toBe(false);
  });
});
