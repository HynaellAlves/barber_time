# Spec — Testes de login (API)

## Objetivo
Cobrir com testes automatizados (Vitest, pacote `api`) as regras de autenticação já implementadas
em `AuthService.login` e `JwtAuthGuard`, que hoje não têm nenhum teste. Nenhuma delas vive na
tela de login do `web` (que só faz `POST /api/auth/login` e repassa a resposta) — a lógica real de
validação de credenciais e de token está no backend.

## Escopo

### 1. `AuthService.login(email, senha)` — combinações de email/senha
- Email certo + senha certa: retorna `{ token }` (login bem-sucedido).
- Email certo + senha errada: lança `UnauthorizedException("Email ou senha inválidos.")`.
- Email errado (não cadastrado) + senha certa (de outra conta) ou qualquer senha: lança a mesma
  `UnauthorizedException("Email ou senha inválidos.")`.
- Email errado + senha errada: lança a mesma `UnauthorizedException("Email ou senha inválidos.")`.
- Usuário desativado (`desactiveAt` preenchido), mesmo com email/senha corretos: lança
  `UnauthorizedException("Usuário desativado.")`.

### 2. `JwtAuthGuard.canActivate` — validade do token
- Token inexistente (sem header `Authorization` ou sem prefixo `Bearer `): lança
  `UnauthorizedException("Token não informado.")`, sem chamar `jwtService.verifyAsync`.
- Token malformado/expirado (verificação do JWT falha, isto é, `jwtService.verifyAsync` rejeita):
  lança `UnauthorizedException("Token inválido ou expirado.")`.
- Token válido no JWT mas sem sessão correspondente, ou sessão com `deletedAt` preenchido
  (logout/invalidada): lança `UnauthorizedException("Sessão inválida ou encerrada.")`.
- Token válido e sessão ativa, mas usuário desativado: lança
  `UnauthorizedException("Usuário desativado.")` e marca a sessão como encerrada
  (`sessao.update` com `deletedAt`).
- Token válido, sessão ativa, usuário ativo: `canActivate` retorna `true`, popula
  `request.user` (com `permissoes` resolvidas a partir do perfil) e `request.token`.

## Fora de escopo
- Teste da tela `web/app/login/page.tsx` e da rota proxy `web/app/api/auth/login/route.ts` — ambas
  só repassam a chamada; a regra de negócio pedida (token/email/senha) está inteiramente no backend.
- Testes de integração real com banco de dados (Prisma mockado, como já é o padrão em
  `perfil.service.spec.ts`).
- Mudanças em `auth.service.ts`/`jwt-auth.guard.ts` — esta spec é só de testes novos.

## Critério de pronto
- `npm test` (api) passa, incluindo os novos arquivos de teste.
- Nenhum arquivo de produção é alterado.
