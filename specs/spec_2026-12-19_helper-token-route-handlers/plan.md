# Plano Técnico — Middleware compartilhado de checagem de token

Data: 2026-12-19

## Arquivo central alterado

`web/proxy.ts`:

```ts
import { NextRequest, NextResponse } from "next/server";

// Rotas de API que nao exigem token: login (ainda nao autenticado) e
// logout (trata o token como opcional, precisa funcionar mesmo sem um).
const ROTAS_API_SEM_CHECAGEM = ["/api/auth/login", "/api/auth/logout"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  if (pathname.startsWith("/api/")) {
    if (ROTAS_API_SEM_CHECAGEM.includes(pathname)) {
      return NextResponse.next();
    }
    if (!token) {
      return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/api/:path*"],
};
```

Comportamento de `"/"` não muda (mesmo redirect de hoje). O que é novo é o ramo `/api/*`.

## Route handlers alterados (remoção da checagem duplicada)

Nos 16 handlers HTTP, dentro dos 11 arquivos abaixo, remove-se só o bloco:

```ts
if (!token) {
  return Response.json({ message: "Não autenticado." }, { status: 401 });
}
```

Mantendo a linha que lê o cookie (`const token = (await cookies()).get("token")?.value;`), já que o `Authorization: Bearer ${token}` ainda precisa dela. A garantia de que `token` sempre estará presente quando o handler rodar vem do Middleware (`matcher` cobre `/api/:path*`, com exceção de login/logout) — não é mais responsabilidade do handler validar isso.

Arquivos:
- `app/api/auditoria/route.ts`
- `app/api/auth/me/route.ts`
- `app/api/barbearias/route.ts` (GET e POST)
- `app/api/barbearias/[id]/route.ts` (PATCH e DELETE)
- `app/api/perfis/route.ts` (GET e POST)
- `app/api/perfis/[id]/permissoes/route.ts`
- `app/api/perfis/[id]/permissoes/[permissaoId]/route.ts`
- `app/api/users/route.ts`
- `app/api/users/[id]/route.ts`
- `app/api/users/[id]/desativar/route.ts`
- `app/api/users/[id]/reativar/route.ts`

`app/api/auth/login/route.ts` e `app/api/auth/logout/route.ts` não mudam (já não tinham/não precisam dessa checagem).

## Testes

- Novo `web/proxy.test.ts`: usa instâncias reais de `NextRequest` (construídas com `new NextRequest(url, { headers: { cookie: "token=..." } })`, deixando o próprio Next.js parsear o cookie) em vez de mocks manuais. Casos:
  - `"/"` sem token → `NextResponse.redirect` pra `/login`.
  - `"/"` com token → `NextResponse.next()` (passa adiante).
  - `"/api/auth/login"` sem token → passa adiante (não bloqueia).
  - `"/api/auth/logout"` sem token → passa adiante (não bloqueia).
  - `"/api/barbearias"` sem token → JSON `401` com a mensagem padrão.
  - `"/api/barbearias"` com token → passa adiante.
- `app/api/auth/me/route.test.ts` e `app/api/barbearias/route.test.ts`: remover o caso de teste "retorna 401 sem chamar a API quando não há cookie token" (esse comportamento deixa de existir no handler — passa a ser responsabilidade do Middleware, já coberto pelo novo `proxy.test.ts`). Os demais casos (repasse de `Authorization`/resultado) continuam, sem mudança.
- Não criar `route.test.ts` novo pros outros 9 arquivos que hoje não têm teste — fora de escopo (não é esta demanda que está introduzindo testes pra eles).

## Fora de escopo (reafirmando o spec)

- Nenhuma alteração no backend NestJS.
- `AuthGate`/páginas do admin não mudam.
- Nenhuma dependência nova.
