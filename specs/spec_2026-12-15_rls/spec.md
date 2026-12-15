# Spec — Row Level Security (RLS) nas tabelas de negócio

## Objetivo
Adicionar defesa em profundidade no banco (Postgres/Render) para que, mesmo em caso de bug ou acesso direto indevido ao banco, uma query sem a permissão correta não retorne linhas — reforçando no banco a mesma regra que hoje só existe nos guards do NestJS. Não é, hoje, isolamento de tenant por barbearia no sentido de dados operacionais por loja (o schema atual não tem `barbeariaId` nas tabelas de negócio além de `Barbearia`/`BarbeariaUsuario`), mas sim reforço de permissionamento a nível de linha.

## Achado crítico (investigação)
A role usada pela API (`barber_time_db_user`) é a **dona** de todas as tabelas. Por padrão, o Postgres ignora RLS para o dono da tabela, mesmo com a policy ativa — a menos que se use `FORCE ROW LEVEL SECURITY`. Para evitar depender desse detalhe frágil, vamos criar uma **role nova, dependente** (`GRANT`ada pela role dona, sem ser dona de nada), que a API passa a usar para todas as queries em runtime. RLS se aplica automaticamente a quem não é dono, sem precisar de `FORCE`. A role atual (`barber_time_db_user`) continua sendo usada só para migrations (é quem roda `prisma migrate deploy`, que precisa de privilégios de DDL).

A role atual já tem `CREATEROLE`/`CREATEDB`, então dá para criar a role nova sem precisar de acesso ao console do Render.

## Escopo — tabelas com RLS
Com base nas decisões tomadas:

**Sem RLS** (tabelas usadas pelo próprio pipeline de autenticação para estabelecer identidade, antes de haver permissões resolvidas):
- `Credencial` (login por email)
- `Sessao` (validação de token)
- `User` (checagem de `desactiveAt` pelo guard)
- `Perfil` (resolução das permissões do usuário, usado pelo próprio guard)
- `PerfilPermissao` (join usado para montar a lista de permissões)
- `Permissao` (**correção pós-deploy**, ver `relat.md`: o mesmo join do guard inclui `Permissao` pra resolver a `chave` de cada permissão; a policy original exigia `perfis.ler`, que ainda não existe nesse momento, e isso quebrava todo login)

**Com RLS** (tabelas de ação de negócio, protegidas por permissão):
- `Barbearia`
- `BarbeariaUsuario`
- `AuditoriaLog`

Cada policy de RLS libera a linha somente se a sessão de banco carregar, via `SET LOCAL`, a permissão necessária (ex.: `barbearias.ler`, `barbearias.editar`, `auditoria.ler`) — replicando no banco a mesma checagem que os guards (`JwtAuthGuard`, guards de permissão por rota) já fazem na aplicação. Sem a permissão setada na sessão, a query retorna 0 linhas (não erro) — esse é o comportamento de defesa em profundidade pedido.

## Mecanismo de propagação do contexto
- Decisão: **cada service seta o contexto manualmente**, chamando `SET LOCAL app.permissoes = '...'` (lista serializada) no início dos métodos que tocam tabelas com RLS, dentro de uma transação Prisma (`SET LOCAL` só vale dentro de uma transação/conexão — fora disso não tem efeito e é descartado no fim da query).
- Risco aceito explicitamente: diferente de um interceptor global, esse padrão depende de cada novo método/service lembrar de setar o contexto. Mesmo risco já discutido (e aceito) na feature de auditoria para a escolha "manual".
- Como ficará, por exemplo, em `BarbeariaService.create`:
  ```ts
  return this.prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL app.permissoes = '${permissoesSerializadas}'`);
    return tx.barbearia.create({ data: { nome } });
  });
  ```
  (a forma exata de serialização/escaping do `SET LOCAL` é decidida na Etapa 2, para evitar SQL injection via permissões — embora `permissoes` venha do token JWT validado, não de input livre do usuário).

## Fora de escopo
- Isolamento de dados operacionais por barbearia (não há ainda tabelas de agendamento/serviço/profissional no schema).
- Qualquer alteração no fluxo de login/guard além de continuar funcionando sem RLS nas tabelas de identidade.
- Rotação/gestão de senha da nova role via secret manager — a senha vai para a variável de ambiente da API no Render, como já é feito com `DATABASE_URL`.
