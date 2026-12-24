import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

function criarRequest(path: string, token?: string, method = "GET"): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method,
    headers: token ? { cookie: `token=${token}` } : {},
  });
}

describe("proxy (middleware)", () => {
  it("/api/auth/login sem token passa adiante (nao exige token)", () => {
    const res = proxy(criarRequest("/api/auth/login"));
    expect(res.status).not.toBe(401);
  });

  it("/api/auth/logout sem token passa adiante (token opcional)", () => {
    const res = proxy(criarRequest("/api/auth/logout"));
    expect(res.status).not.toBe(401);
  });

  it("/api/barbearias sem token retorna 401 em JSON", async () => {
    const res = proxy(criarRequest("/api/barbearias"));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ message: "Não autenticado." });
  });

  it("/api/barbearias com token passa adiante", () => {
    const res = proxy(criarRequest("/api/barbearias", "token-123"));
    expect(res.status).not.toBe(401);
  });

  it("/api/appointments/lookup/:code sem token passa adiante (consulta publica)", () => {
    const res = proxy(criarRequest("/api/appointments/lookup/AB12CD"));
    expect(res.status).not.toBe(401);
  });

  it("/api/public-booking/barbershops sem token passa adiante", () => {
    const res = proxy(criarRequest("/api/public-booking/barbershops"));
    expect(res.status).not.toBe(401);
  });

  it("/api/public-booking/barbershops/:id/barbers sem token passa adiante", () => {
    const res = proxy(criarRequest("/api/public-booking/barbershops/barb-1/barbers"));
    expect(res.status).not.toBe(401);
  });

  it("POST /api/appointments sem token passa adiante (criacao publica)", () => {
    const res = proxy(criarRequest("/api/appointments", undefined, "POST"));
    expect(res.status).not.toBe(401);
  });

  it("GET /api/appointments sem token continua exigindo autenticacao", async () => {
    const res = proxy(criarRequest("/api/appointments"));
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body).toEqual({ message: "Não autenticado." });
  });
});
