# Spec — Criar perfis de acesso (rota de API)

## Objetivo
Permitir criar novos perfis de acesso via API/UI, em vez de só os dois perfis fixos (ADMIN, BARBEIRO).

## Achado do levantamento
Hoje `role` é um **enum Prisma fixo** (`Role { ADMIN, BARBEIRO }`), usado em `Perfil.role` (único) e `User.role`. Um enum não aceita valores novos em runtime — só via migration de schema. Por isso, para permitir "criar perfil" de verdade, é preciso remover o enum e tornar `role` um campo de texto livre (`String`).

### Pontos de acoplamento ao enum (confirmados via grep)
- **API**: `user.service.ts` tem regra de negócio específica codificada nos valores atuais:
  - `role === 'BARBEIRO'` exige `barbeariaId`.
  - `role === 'ADMIN'` não pode ter `barbeariaId`.
  - `jwt-auth.guard.ts` busca `Perfil` por `payload.role` (passa a ser string, sem mudança de lógica).
  - `auth.service.ts` apenas repassa `role` do usuário (sem mudança de lógica).
- **Frontend**: tipagem `"ADMIN" | "BARBEIRO"` em `NovoUsuarioModal`, `UsuarioAcoes`, `UsuariosTabela`, `page.tsx` (usuários e perfis), `EditarPermissoesCampos`, `PerfisTabela`. O select de cargo em `NovoUsuarioModal` tem as duas opções fixas no JSX.

## Decisão de escopo
- `Role` deixa de ser enum; `Perfil.role` e `User.role` passam a ser `String` (mantendo `@unique` em `Perfil.role`).
- A regra de negócio "BARBEIRO precisa de barbearia / ADMIN não pode ter barbearia" **permanece hardcoded** para esses dois valores específicos (continuam sendo os únicos perfis com regra de vínculo a barbearia). Um perfil novo criado pelo usuário **não** terá vínculo obrigatório/proibido com barbearia — ele simplesmente não cai em nenhuma das duas condições especiais.
- O **select de cargo ao criar usuário** (`NovoUsuarioModal`) passa a listar dinamicamente os perfis ativos cadastrados (via `/api/perfis`), não mais as duas opções fixas no JSX.
- Nova rota `POST /perfis` cria um `Perfil` novo (`role` + `descricao`), sem permissões atribuídas (atribuição é feita depois pela tela de Perfis já existente).
- Permissão nova: `perfis.criar`.

## Fora de escopo
- Migrar a regra de vínculo a barbearia para ser configurável por perfil (ex: flag "exige barbearia"). Fica como possível evolução futura, não faz parte desta spec.
- Excluir perfis (não pedido).
