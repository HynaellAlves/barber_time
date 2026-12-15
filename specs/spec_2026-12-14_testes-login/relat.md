# Relatório — Testes de login (API)

## O que foi feito
Criados 2 arquivos de teste novos, cobrindo as regras de autenticação em `AuthService.login` e
`JwtAuthGuard.canActivate`, que não tinham nenhuma cobertura:

- `api/src/auth/auth.service.spec.ts` (5 testes) — email+senha certos (sucesso, cria sessão);
  email certo+senha errada; email errado (qualquer senha, inclusive uma senha válida de outra
  conta); email errado+senha errada; usuário desativado mesmo com credenciais corretas. Todas as
  três combinações de erro de credencial caem na mesma `UnauthorizedException("Email ou senha
  inválidos.")`, como já era o comportamento do serviço.
- `api/src/auth/jwt-auth.guard.spec.ts` (6 testes) — token inexistente; token inválido/expirado;
  token válido sem sessão; token válido com sessão encerrada (`deletedAt`); token válido com
  usuário desativado (e confirma que a sessão é encerrada nesse caso); token válido, sessão ativa
  e usuário ativo (confirma que `request.user`/`request.token` são populados corretamente).

Nenhum arquivo de produção foi alterado.

## Ajuste durante a execução
`argon2.verify`, mockado no nível do módulo (`vi.mock("argon2", ...)`), mantinha as chamadas de um
teste para o outro dentro do mesmo arquivo, quebrando a asserção "não foi chamado" do caso de
email errado. Corrigido com `afterEach(() => vi.clearAllMocks())` em `auth.service.spec.ts`.

## Validação
- `npm test` (api): 7 arquivos, 30 testes, todos passando (11 novos + 19 pré-existentes).
- `npm test` (web): 8 arquivos, 26 testes, inalterado.
- `npm run build` (api): passou limpo.
- `npm audit --omit=dev` (api): 0 vulnerabilidades.
- `git status`: confirma que só os 2 arquivos de teste novos e a pasta `specs/` foram adicionados.

## Fora de escopo (decisão já registrada na spec)
- Tela `web/app/login/page.tsx` e a rota proxy `web/app/api/auth/login/route.ts` continuam sem
  teste — ambas só repassam a chamada; a regra de negócio pedida vive inteiramente no backend.
