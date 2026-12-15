# Plano — Testes de login (API)

## Arquivos novos
1. `api/src/auth/auth.service.spec.ts`
2. `api/src/auth/jwt-auth.guard.spec.ts`

Nenhum arquivo de produção é alterado. `jwt-expiration.ts` não precisa de teste próprio (função
pura e simples, fora do escopo pedido).

## 1. `auth.service.spec.ts`

### Mocks
- `PrismaService`: objeto com `credencial.findUnique`, `sessao.create`, `user.findUnique` como
  `vi.fn()` (padrão igual a `perfil.service.spec.ts`).
- `JwtService`: `{ signAsync: vi.fn().mockResolvedValue("token-fixo") }`.
- `argon2`: mockado via `vi.mock("argon2", () => ({ verify: vi.fn() }))`, já que `AuthService`
  importa `* as argon2` — o mock precisa expor `verify` como `vi.fn()` controlável por teste
  (`argon2.verify.mockResolvedValue(true/false)`).

### Fixture
```ts
const credencialFixture = {
  email: "ana@exemplo.com",
  senha: "hash-armazenado",
  user: { id: "user-1", role: "GERENTE", desactiveAt: null },
};
```

### Casos
- **Email certo + senha certa**: `credencial.findUnique` resolve `credencialFixture`;
  `argon2.verify` resolve `true`; `user.desactiveAt` é `null`. Chama `login(email, senhaCerta)` e
  afirma que resolve `{ token: "token-fixo" }`; afirma que `sessao.create` foi chamado com
  `userId`/`token`/`expiresAt` (checar `data.userId === "user-1"` e `data.token === "token-fixo"`).
- **Email certo + senha errada**: `credencial.findUnique` resolve `credencialFixture`;
  `argon2.verify` resolve `false`. Afirma `UnauthorizedException` com mensagem
  `"Email ou senha inválidos."`; `sessao.create` não é chamado.
- **Email errado + senha "certa" (de outra conta) ou qualquer senha**: `credencial.findUnique`
  resolve `null`. Afirma a mesma `UnauthorizedException`; `argon2.verify` não é chamado (já que o
  código retorna antes de chegar lá).
- **Email errado + senha errada**: mesmo caso acima (ambos caem em `credencial === null`); um único
  teste cobre a combinação, já que o comportamento do serviço não distingue "senha errada" de
  "senha também seria errada" quando o email nem existe.
- **Usuário desativado**: `credencial.findUnique` resolve uma variante de `credencialFixture` com
  `user.desactiveAt` preenchido; `argon2.verify` resolve `true`. Afirma
  `UnauthorizedException("Usuário desativado.")`; `sessao.create` não é chamado.

## 2. `jwt-auth.guard.spec.ts`

### Mocks
- `JwtService`: `{ verifyAsync: vi.fn() }`.
- `PrismaService`: `{ sessao: { findUnique: vi.fn(), update: vi.fn() }, user: { findUnique: vi.fn() }, perfil: { findUnique: vi.fn() } }`.
- Helper `contexto(request)` igual ao usado em `barbearia-permissao.guard.spec.ts`
  (`switchToHttp().getRequest()` retornando o objeto passado).

### Casos
- **Token inexistente** (sem header `Authorization`, ou sem prefixo `Bearer `): chama
  `canActivate(contexto({ headers: {} }))`; afirma que rejeita com
  `UnauthorizedException("Token não informado.")`; afirma que `jwtService.verifyAsync` não foi
  chamado.
- **Token inválido/expirado**: header `Authorization: "Bearer token-x"`; `verifyAsync` rejeita
  (`mockRejectedValue(new Error("jwt expired"))`). Afirma rejeição com
  `UnauthorizedException("Token inválido ou expirado.")`.
- **Token válido mas sem sessão** (ou sessão com `deletedAt`): `verifyAsync` resolve
  `{ userId: "user-1", role: "GERENTE" }`; `sessao.findUnique` resolve `null` (um teste) e depois
  `{ deletedAt: new Date() }` (outro teste). Ambos afirmam
  `UnauthorizedException("Sessão inválida ou encerrada.")`; `user.findUnique` não é chamado nesses
  casos (o guard lança antes de chegar lá).
- **Token válido, sessão ativa, usuário desativado**: `sessao.findUnique` resolve
  `{ deletedAt: null }`; `user.findUnique` resolve `{ desactiveAt: new Date() }`. Afirma
  `UnauthorizedException("Usuário desativado.")`; afirma que `sessao.update` foi chamado com
  `where: { token }` e `data.deletedAt` preenchido.
- **Token válido, sessão ativa, usuário ativo**: `sessao.findUnique` resolve `{ deletedAt: null }`;
  `user.findUnique` resolve `{ desactiveAt: null }`; `perfil.findUnique` resolve
  `{ desactiveAt: null, permissoes: [{ permissao: { chave: "barbearias.ler" } }] }`. Afirma que
  `canActivate` resolve `true`; afirma que `request.user` contém
  `{ userId: "user-1", role: "GERENTE", permissoes: ["barbearias.ler"] }` e `request.token` é o
  token enviado.

## Observações técnicas
- `vi.mock("argon2", ...)` precisa ficar no topo do arquivo (hoisting do Vitest), antes do import
  de `AuthService`.
- Os dois arquivos seguem o padrão já usado no projeto: instanciar a classe diretamente com os
  mocks injetados no construtor (sem `Test.createTestingModule` do Nest, que não é usado em nenhum
  spec existente).

## Critério de pronto
- 2 arquivos de teste novos, cobrindo os 5 casos de `login` e os 5 de `canActivate` descritos na
  spec.
- `npm test` (api) passa, suíte completa (web + api) permanece verde.
