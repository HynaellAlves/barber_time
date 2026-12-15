# Plano — Row Level Security (RLS) nas tabelas de negócio

## 1. Nova role de banco (dependente, não dona)

Migration raw SQL (via `prisma migrate dev --create-only`), rodada pela role atual (`barber_time_db_user`, que tem `CREATEROLE`):

```sql
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'barber_time_app') THEN
    CREATE ROLE barber_time_app LOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO barber_time_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO barber_time_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO barber_time_app;
```

A senha **não** entra na migration (ficaria versionada em texto plano). Depois de aplicar a migration, rodo `ALTER ROLE barber_time_app WITH PASSWORD '<gerada>'` manualmente contra o banco de dev, e aponto o resultado para uma nova variável de ambiente `DATABASE_URL_APP` (mesmo host/porta/db, usuário/senha novos). Essa variável vai para `api/.env` (gitignorado) e precisa ser criada manualmente no Render também — isso eu não consigo fazer por aqui; vou te passar o valor pra colar lá quando chegarmos nessa etapa.

`DATABASE_URL` continua sendo a role dona, usada só por `prisma migrate`/`prisma db seed`/scripts administrativos. `PrismaService` passa a usar `DATABASE_URL_APP`:

```ts
super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_APP }) });
```

## 2. RLS: função auxiliar + policies

Segunda migration raw SQL:

```sql
CREATE OR REPLACE FUNCTION app_tem_permissao(permissao text) RETURNS boolean AS $$
  SELECT COALESCE(
    (',' || current_setting('app.permissoes', true) || ',') LIKE ('%,' || permissao || ',%'),
    false
  );
$$ LANGUAGE sql STABLE;

-- Barbearia
ALTER TABLE "Barbearia" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbearia_select ON "Barbearia" FOR SELECT
  USING (app_tem_permissao('barbearias.ler') OR app_tem_permissao('usuarios.criar') OR app_tem_permissao('usuarios.editar'));
CREATE POLICY barbearia_insert ON "Barbearia" FOR INSERT
  WITH CHECK (app_tem_permissao('barbearias.criar'));
CREATE POLICY barbearia_update ON "Barbearia" FOR UPDATE
  USING (app_tem_permissao('barbearias.editar')) WITH CHECK (app_tem_permissao('barbearias.editar'));
CREATE POLICY barbearia_delete ON "Barbearia" FOR DELETE
  USING (app_tem_permissao('barbearias.excluir'));

-- BarbeariaUsuario
ALTER TABLE "BarbeariaUsuario" ENABLE ROW LEVEL SECURITY;
CREATE POLICY barbearia_usuario_select ON "BarbeariaUsuario" FOR SELECT
  USING (app_tem_permissao('usuarios.ler') OR app_tem_permissao('barbearias.ler'));
CREATE POLICY barbearia_usuario_insert ON "BarbeariaUsuario" FOR INSERT
  WITH CHECK (app_tem_permissao('usuarios.criar'));
CREATE POLICY barbearia_usuario_update ON "BarbeariaUsuario" FOR UPDATE
  USING (app_tem_permissao('usuarios.editar')) WITH CHECK (app_tem_permissao('usuarios.editar'));

-- Permissao: ficou de fora do RLS (ver correção pós-deploy no relat.md) — o
-- JwtAuthGuard faz join com ela pra montar a propria lista de permissoes,
-- antes de haver qualquer app.permissoes definido.

-- AuditoriaLog
CREATE OR REPLACE FUNCTION app_permissao_para_auditoria(entidade text, acao text) RETURNS text AS $$
  SELECT CASE entidade || ':' || acao
    WHEN 'Barbearia:CRIAR' THEN 'barbearias.criar'
    WHEN 'Barbearia:EDITAR' THEN 'barbearias.editar'
    WHEN 'Barbearia:EXCLUIR' THEN 'barbearias.excluir'
    WHEN 'Perfil:CRIAR' THEN 'perfis.criar'
    WHEN 'PerfilPermissao:ATRIBUIR_PERMISSAO' THEN 'perfis.editar'
    WHEN 'PerfilPermissao:REVOGAR_PERMISSAO' THEN 'perfis.editar'
    WHEN 'User:CRIAR' THEN 'usuarios.criar'
    WHEN 'User:EDITAR' THEN 'usuarios.editar'
    WHEN 'User:DESATIVAR' THEN 'usuarios.desativar'
    WHEN 'User:ATIVAR' THEN 'usuarios.desativar'
    ELSE NULL
  END;
$$ LANGUAGE sql IMMUTABLE;

ALTER TABLE "AuditoriaLog" ENABLE ROW LEVEL SECURITY;
CREATE POLICY auditoria_select ON "AuditoriaLog" FOR SELECT
  USING (app_tem_permissao('auditoria.ler'));
CREATE POLICY auditoria_insert ON "AuditoriaLog" FOR INSERT
  WITH CHECK (app_tem_permissao(app_permissao_para_auditoria(entidade, acao)));
```

A policy de INSERT passa a checar a **mesma permissão que o guard da rota de origem já exigiu** para a ação que está sendo registrada (ex.: um registro `Barbearia`/`CRIAR` só entra se a sessão tiver `barbearias.criar`) — em vez de liberar qualquer insert incondicionalmente. Isso fecha a lacuna de uma conexão crua (sem ter passado pelo pipeline de guards) conseguir gravar um registro de auditoria falso.

**Decisão a confirmar**: o SELECT de `Barbearia` também libera para quem tem `usuarios.criar`/`usuarios.editar` — porque `UserService.create`/`update` precisam ler `Barbearia` só pra validar que o `barbeariaId` informado existe (FK), e quem cria/edita usuário não necessariamente tem `barbearias.ler`. Sem isso, cadastrar um BARBEIRO vinculado a uma barbearia quebraria. Mesma lógica em `BarbeariaUsuario` (SELECT liberado também por `barbearias.ler`, caso algum admin de barbearia precise consultar vínculos).

`AuditoriaLog` INSERT fica `WITH CHECK (true)`: a escrita de auditoria é efeito colateral de outra ação já permissionada (criar barbearia, editar perfil, etc.), não existe uma permissão própria de "pode gravar auditoria" no catálogo — o controle real já aconteceu no guard da rota que disparou a ação.

`BarbeariaUsuario` não tem policy de DELETE porque nenhum código hoje apaga vínculo (sem código ≠ sem necessidade futura, mas fora de escopo agora); sem policy, DELETE simplesmente afeta 0 linhas — mesmo comportamento de defesa combinado na spec.

## 3. Camada de aplicação — helper de contexto

Novo `api/src/prisma/com-permissoes.ts`:

```ts
import type { PrismaService } from './prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

const CHAVE_VALIDA = /^[a-z]+\.[a-z]+$/;

export function comPermissoes<T>(
  prisma: PrismaService,
  permissoes: string[],
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  const lista = permissoes.filter((p) => CHAVE_VALIDA.test(p)).join(',');

  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL app.permissoes = '${lista}'`);
    return fn(tx);
  });
}
```

`SET LOCAL` não aceita parâmetro via bind (`$1`) no protocolo do Postgres — por isso o valor é interpolado direto na string. Para fechar a superfície de SQL injection mesmo sendo uma lista de permissões vindas do catálogo (não de input livre do usuário), qualquer item fora do formato `algo.algo` é descartado antes de montar a string.

## 4. Pontos de código a alterar (inventário completo das queries nas 4 tabelas)

| Arquivo | Método | Tabela(s) | Permissão exigida |
|---|---|---|---|
| `barbearia.service.ts` | `create` | Barbearia | `barbearias.criar` |
| `barbearia.service.ts` | `findAll` | Barbearia | `barbearias.ler` |
| `barbearia.service.ts` | `update` | Barbearia | `barbearias.editar` |
| `barbearia.service.ts` | `remove` | Barbearia | `barbearias.excluir` |
| `user.service.ts` | `create` | Barbearia (FK check) + BarbeariaUsuario (create) | `usuarios.criar` |
| `user.service.ts` | `update` | Barbearia (FK check) + BarbeariaUsuario (upsert) | `usuarios.editar` |
| `auditoria.service.ts` | `findAll` | AuditoriaLog | `auditoria.ler` |
| `auditoria.service.ts` | `gravar` (INSERT) | AuditoriaLog | a permissão mapeada de `(entidade, acao)` — ver `app_permissao_para_auditoria` acima |

Os 4 métodos públicos de `AuditoriaService` (`registrarBarbearia`, `registrarPerfil`, `registrarPerfilPermissao`, `registrarUsuario`) ganham um parâmetro `permissoes: string[]`, repassado pelos 10 pontos de chamada nos controllers (hoje só passam `userId`/`acao`/`registro`). Isso é além da lista da tabela acima, que cobre só os métodos que leem/escrevem nas 4 tabelas diretamente — aqui é necessário em todos os controllers que chamam `auditoriaService.registrarX`, já que o INSERT de auditoria agora também exige contexto de permissão.

Cada controller passa a repassar `req.user.permissoes` pro service (hoje só repassa pra auditoria, e agora passa pra auditoria **e** pro service de negócio). Em `user.service.ts`, a leitura de `Barbearia` (hoje feita fora da transação principal) passa a entrar dentro do mesmo `comPermissoes(...)`, unificando num só `SET LOCAL`/transação.

## 5. Testes
- Novos testes de policy, direto no Postgres de dev (via script `tsx` descartável, como fizemos no trigger de imutabilidade): confirmar que uma sessão sem `app.permissoes` setado recebe 0 linhas em SELECT/INSERT/UPDATE/DELETE nas 4 tabelas, e que setar a permissão certa libera.
- Specs unitários (`*.service.spec.ts`) atualizados: mocks de `$transaction`/`$executeRawUnsafe`, e novos casos verificando que o `SET LOCAL` é chamado com a string de permissões esperada antes da query de negócio.
- Reexecutar toda a suíte (`npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`) após as mudanças.

## 6. Fora de escopo (confirmado na Etapa 1)
- `Credencial`, `Sessao`, `User`, `Perfil`, `PerfilPermissao`, `Permissao` (esta última, correção pós-deploy — ver `relat.md`): sem RLS.
- Isolamento de dados operacionais por barbearia (não há tabelas de agendamento/serviço ainda).
- Rotação automática de senha da nova role.
