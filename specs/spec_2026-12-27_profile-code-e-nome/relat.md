# Relatório de Validação — Separar código e nome no Profile

## Escopo validado
Separação do campo único `Profile.role` em dois campos: `code` (identificador técnico usado nas checagens, ex.: `ADMIN`, `BARBER`) e `name` (nome em português para exibição, ex.: "Administrador", "Barbeiro"). `description` permanece como texto explicativo mais verboso.

## Banco de dados
- Migração `20261227T1907_profile_code_e_nome` aplicada com sucesso em produção (única base configurada, via `DATABASE_URL`).
- Operações: rename `Profile.role` → `Profile.code`, drop do índice único antigo, add column `name` (nullable), backfill via SQL (`ADMIN`→"Administrador", `BARBER`→"Barbeiro"), `SET NOT NULL` em `name`, novo índice único `Profile_code_key`.
- Conferido: não há `@@rls` em `Profile`, então nenhuma política de segurança foi tocada.

## Backend
- `seed.ts`, `jwt-auth.guard.ts`, `user.service.ts` ajustados para usar `code` em vez de `role` ao consultar/criar `Profile`.
- `profile.service.ts` (`findAll`) não precisou de alteração — já retorna todas as colunas.
- `User.role` (campo separado, sem FK) não foi alterado — fora do escopo, mantém o débito já documentado sobre checagem literal de role.

## Frontend
- `admin/profiles`: tabela e modal de detalhe agora exibem `name` como principal e `code` como campo técnico adicional (novo campo "Código" no modal).
- `admin/users`: dropdown de cargo (`NewUserModal`, `UserDetailModal`) passou a usar `p.code` como valor salvo e `p.name` como rótulo exibido — antes usava `p.description` (texto verboso), ajustado conforme a distinção pedida pelo usuário.

## Testes
- API: `npx tsc --noEmit && npx vitest run` → 159/159 testes, 25 arquivos, sem erros de tipo.
- Web: `npx tsc --noEmit && npx vitest run` → 124/124 testes, 24 arquivos, sem erros de tipo.
- Nenhuma regressão introduzida.

## Fora do escopo (confirmado, não tocado)
- `User.role` e a checagem literal de role em guards/portas de entrada (débito já registrado em `DEBITOS.md`).
- `manual-functions.sql` (funções Postgres fora do tracking do Prisma).

## Conclusão
Mudança aplicada de ponta a ponta (schema, migração, backend, frontend) e validada. Pronta para commit.
