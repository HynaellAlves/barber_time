# Relatório — Row Level Security (RLS) nas tabelas de negócio

## O que foi feito
1. **Nova role de banco dependente** `barber_time_app` (não dona de nenhuma tabela), criada via migration (`20261215025306_rls_app_role`), com `GRANT SELECT/INSERT/UPDATE/DELETE` em todas as tabelas + `ALTER DEFAULT PRIVILEGES` (pra tabelas futuras ganharem acesso automaticamente). Senha gerada e setada fora do versionamento; a connection string ficou em `DATABASE_URL_APP` (novo `.env`, gitignorado, e novo campo em `render.yaml` como `sync: false` — **precisa ser configurado manualmente no Render antes do próximo deploy**, mesma forma que `DATABASE_URL`).
2. **RLS habilitado em 4 tabelas** (`Barbearia`, `BarbeariaUsuario`, `Permissao`, `AuditoriaLog`), via migration `20261215025437_rls_policies`, com policies checando `app.permissoes` (setado por `SET LOCAL` em cada transação) através da função `app_tem_permissao(chave)`.
3. **`AuditoriaLog` INSERT** usa uma função de mapeamento `app_permissao_para_auditoria(entidade, acao)` que exige a mesma permissão que o guard da rota de origem já checou — não é um "sempre permite".
4. **Helper `comPermissoes()`** (`api/src/prisma/com-permissoes.ts`): abre uma transação, filtra as chaves de permissão contra o formato `algo.algo` (fecha a única via de SQL injection no `SET LOCAL`, que não aceita bind de parâmetro) e seta o contexto antes de rodar a query.
5. **Serviços e controllers atualizados** pra repassar `permissoes` do usuário autenticado:
   - `BarbeariaService` (create/findAll/update/remove) — todas as 4 operações.
   - `PerfilService.findAll` — só a parte que lê `Permissao` (catálogo).
   - `UserService.create`/`update` — a checagem de FK em `Barbearia` (antes feita fora da transação) foi unificada dentro do mesmo `comPermissoes(...)` que já escrevia `BarbeariaUsuario`.
   - `AuditoriaService` — os 4 métodos públicos e `findAll` ganharam parâmetro `permissoes`.
   - Os 3 controllers (`BarbeariaController`, `PerfilController`, `UserController`) passam a repassar `req.user.permissoes` tanto pro service de negócio quanto pro `auditoriaService.registrarX`.
6. **Testes novos**: `com-permissoes.spec.ts`, `barbearia.service.spec.ts` (não existia antes), `auditoria.service.spec.ts` reescrito com o novo mock de `$transaction`/`$executeRawUnsafe`.
7. **Verificação manual contra o banco de dev** (script `tsx` descartável, removido depois): confirmado que, conectando como `barber_time_app` sem `app.permissoes` setado, `SELECT`/`INSERT` nas tabelas com RLS são bloqueados (`new row violates row-level security policy`); com a permissão certa, funcionam normalmente; tabelas sem RLS (`User`, etc.) continuam acessíveis livremente pela mesma role.

## Validação
- `npm run lint` (api): limpo.
- `npx tsc --noEmit`: limpo.
- `npm test`: 50/50 (11 arquivos) — os logs de erro no output são esperados (teste de falha deliberada de gravação de auditoria, mesmo padrão já usado antes).
- `npm run build`: limpo.
- `npm audit --omit=dev`: 0 vulnerabilidades.
- Verificação de RLS ao vivo contra o Postgres de dev: comportamento confirmado em todos os casos (sem permissão, permissão errada, permissão certa, tabela sem RLS).

## Correção pós-deploy: RLS em `Permissao` quebrava todo login

Depois do primeiro deploy, todo request autenticado (inclusive `GET /auth/me` logo após o login) passou a retornar 401 "Token inválido ou expirado." — mesmo com login bem-sucedido. Causa raiz: o `JwtAuthGuard` monta a lista de permissões da sessão via um join `Perfil` → `PerfilPermissao` → `Permissao`, e isso acontece **antes** de haver qualquer `app.permissoes` definido (é esse join que produz esse valor). Como a policy de SELECT de `Permissao` exigia `perfis.ler`, o join vinha com `permissao: null` em cada item, e o guard quebrava ao acessar `p.permissao.chave` — um erro de JS comum, mascarado pelo catch genérico do guard como "token inválido".

`Permissao` estava na lista "Com RLS" desde a Etapa 1/2 (decisão conjunta, não um desvio do plano) — o problema só apareceu ao testar de ponta a ponta, porque o impacto no próprio pipeline de autenticação não tinha sido percebido até então.

**Correção aplicada** (migration `20261215031912_rls_permissao_fix`): `Permissao` passou pra lista "sem RLS", junto com `Credencial`/`Sessao`/`User`/`Perfil`/`PerfilPermissao` — reconhecendo que ela é estruturalmente parte do mesmo pipeline de identidade/permissão, não uma tabela de negócio isolada. `PerfilService.findAll` voltou a ler `Permissao` direto, sem `comPermissoes(...)`. A tela de perfis continua protegida pelo guard de rota (`perfis.ler`), só sem a camada extra de RLS no banco para essa tabela específica.

Verificado de ponta a ponta localmente após a correção: login → `/auth/me` → `/barbearias` → `/perfis`, todos `200`.

**Atenção**: essa correção precisa ser reaplicada em produção (nova migration) e a API redeployada — o primeiro deploy já estava no ar com o bug.

## Decisões tomadas durante a execução (além do que já estava no plano)
- `AuditoriaLog` INSERT: trocado de "sempre permite" pra checar a permissão mapeada de `(entidade, acao)` — decisão do dono do produto durante a Etapa 2, incorporada à migration.
- A leitura de `Barbearia` dentro de `UserService.create`/`update` (validação de FK) foi movida pra dentro da mesma transação que já escrevia `BarbeariaUsuario`, em vez de ficar numa leitura solta antes — unifica num só `SET LOCAL` por operação.

## Pendência que depende de você
- **Configurar `DATABASE_URL_APP` no Render** antes do próximo deploy da API (mesmo valor gerado localmente, ou gerar uma senha nova direto em produção pra essa role — a role e as `GRANT`s já existem no banco de produção também, já que é o mesmo Postgres usado em dev/prod neste projeto). Sem essa variável, a API não sobe (o `PrismaService` não teria `connectionString`).

## Fora de escopo (confirmado na Etapa 1)
- `Credencial`, `Sessao`, `User`, `Perfil`, `PerfilPermissao`: sem RLS (usadas pelo próprio pipeline de autenticação antes de haver permissões resolvidas).
- Isolamento de dados operacionais por barbearia (não há tabelas de agendamento/serviço ainda).
- Rotação automática de senha da role `barber_time_app`.
