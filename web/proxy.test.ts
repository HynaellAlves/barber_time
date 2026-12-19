import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

function criarRequest(path: string, token?: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    headers: token ? { cookie: `token=${token}` } : {},
  });
}

describe("proxy (middleware)", () => {
  it("'/' sem token redireciona para /login", () => {
    const res = proxy(criarRequest("/"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/login");
  });

  it("'/' com token passa adiante", () => {
    const res = proxy(criarRequest("/", "token-123"));
    expect(res.headers.get("location")).toBeNull();
  });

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
});
