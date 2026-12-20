import { describe, expect, it } from "vitest";
import { CACHE_TTL_MS, isExpired } from "./cache";

describe("isExpired", () => {
  it("retorna true quando atualizadoEm e null", () => {
    expect(isExpired(null)).toBe(true);
  });

  it("retorna false para um timestamp recente (agora)", () => {
    expect(isExpired(new Date().toISOString())).toBe(false);
  });

  it("retorna true para um timestamp com mais de 5min", () => {
    const antigo = new Date(Date.now() - CACHE_TTL_MS - 1).toISOString();
    expect(isExpired(antigo)).toBe(true);
  });

  it("retorna false para um timestamp a 4min59s (ainda dentro do TTL)", () => {
    const quaseExpirado = new Date(Date.now() - (CACHE_TTL_MS - 1000)).toISOString();
    expect(isExpired(quaseExpirado)).toBe(false);
  });
});
