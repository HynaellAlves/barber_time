# Relatório de Execução — Select de cargo/perfil no modal de editar usuário

Data: 2026-12-16

## O que foi feito

### 1. RLS: policy de DELETE em `BarbeariaUsuario`
Migration `20261216004957_barbearia_usuario_delete_policy`:
```sql
CREATE POLICY barbearia_usuario_delete ON "BarbeariaUsuario" FOR DELETE
  USING (app_tem_permissao('usuarios.editar'));
```
Resolve a dívida DT-1 (`docs/Dívidas.md`), já que a troca de cargo abaixo passou a precisar excluir o vínculo existente quando o usuário deixa de ser BARBEIRO.

Verificado contra o Postgres de dev com a role `barber_time_app`: confirmado que o DELETE só afeta a linha quando o contexto `app.permissoes` satisfaz tanto a policy de DELETE (`usuarios.editar`) quanto a policy de SELECT da mesma tabela (`usuarios.ler` OU `barbearias.ler`) — comportamento padrão do Postgres para UPDATE/DELETE sob RLS. Não é um problema na prática: todo papel com `usuarios.editar` (ADMIN) também tem `usuarios.ler`.

### 2. API: `UserService.update` passa a aceitar troca de cargo
- `UpdateUserInput` ganhou `role?: string`.
- `update()` recalcula o cargo final (`data.role ?? user.role`), reaplica as mesmas regras de `create()`:
  - ADMIN não pode ter `barbeariaId`.
  - BARBEIRO precisa de `barbeariaId` (próprio ou já vinculado).
- Quando o cargo muda para algo diferente de BARBEIRO, o vínculo `BarbeariaUsuario` existente é removido (`deleteMany`) dentro da mesma transação `comPermissoes`.
- Quando `barbeariaId` é informado, segue fazendo `upsert` do vínculo (fluxo de trocar a barbearia de um barbeiro, que já existia).
- `UserController` repassa `role` no corpo de `PATCH /users/:id`.

### 3. Testes novos: `user.service.spec.ts`
6 casos cobrindo: BARBEIRO→ADMIN remove vínculo; ADMIN→BARBEIRO exige `barbeariaId` quando não há vínculo; ADMIN→BARBEIRO funciona com `barbeariaId`; BARBEIRO→BARBEIRO só troca a barbearia sem apagar antes; ausência de troca de cargo não mexe no vínculo; ADMIN+`barbeariaId` é rejeitado.

### 4. Web: select de cargo no modal de edição
- `page.tsx` (`PainelUsuarios`) passa a buscar `GET /perfis` em paralelo com `/barbearias`/`/users`, filtra perfis ativos e repassa para `UsuariosTabela`.
- `UsuariosTabela.tsx` repassa `perfis` para `UsuarioFormEdicao`.
- `UsuarioAcoes.tsx`: `UsuarioFormEdicao` ganhou um `<select>` de cargo, com estado local `role` inicializado a partir de `user.role`. O select de barbearia passou a reagir a esse estado local (não mais ao `user.role` original), então aparece/desaparece dinamicamente conforme o cargo escolhido. Se o cargo atual do usuário não estiver entre os perfis ativos (ex.: perfil desativado), ele ainda aparece como opção extra, evitando que o select mude silenciosamente o valor. O PATCH enviado inclui `role` e, condicionalmente, `barbeariaId`.

### 5. Documentação de dívidas técnicas
`docs/Dívidas.md` restruturado em duas seções — **Dívidas Abertas** e **Dívidas Fechadas** — mantendo a numeração `DT-N` única em todo o documento. `DT-1` foi movida para "Fechadas" com data de fechamento (2026-12-16) e resolução (a policy de DELETE criada nesta feature).

## Validação

- **API**: `tsc --noEmit` limpo; `oxlint` limpo; `vitest` 56/56 (12 arquivos, incluindo o novo `user.service.spec.ts`); `nest build` limpo.
- **Web**: `tsc --noEmit` limpo; `eslint` limpo; `vitest` 26/26 (8 arquivos); `next build` limpo (18 rotas, nenhum erro).

## Pendências / próximos passos
- Commit e push ainda não realizados — aguardando confirmação do usuário.
- Fluxo não foi exercitado end-to-end contra a API local (apenas testes unitários mockados); se desejado, pode ser feito antes do commit.
