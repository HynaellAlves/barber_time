# Plano — Select de cargo/perfil no modal de editar usuário

## 1. RLS — policy de DELETE em `BarbeariaUsuario`
Migration (`--create-only`, raw SQL):
```sql
CREATE POLICY barbearia_usuario_delete ON "BarbeariaUsuario" FOR DELETE
  USING (app_tem_permissao('usuarios.editar'));
```

## 2. API — `UserService.update`
```ts
interface UpdateUserInput {
  nome?: string;
  email?: string;
  role?: string;
  barbeariaId?: string;
}
```

Dentro de `update(id, data, permissoes)`:
- Validação (fora da transação, igual já é hoje): se `data.role === 'BARBEIRO'` e não vier `barbeariaId` nem já existir vínculo — exige `barbeariaId`. Se `data.role === 'ADMIN'` e vier `barbeariaId` — rejeita.
- Dentro do `comPermissoes(...)`:
  - Se `data.role` for informado e for diferente de `BARBEIRO`: `tx.barbeariaUsuario.deleteMany({ where: { userId: id } })` (hard delete do(s) vínculo(s) existente(s) — `deleteMany` em vez de `delete` porque pode não existir vínculo nenhum, e `delete` por `where` único exigiria checar antes).
  - Atualiza `tx.user.update({ data: { ...(data.role ? { role: data.role } : {}) , ... } })`.
  - Mantém o fluxo já existente de `barbeariaUsuario.upsert` quando `data.barbeariaId` vier (cargo já é ou está virando BARBEIRO).

## 3. Web
- `page.tsx` (`/admin/usuarios`): a função `PainelUsuarios` passa a buscar `perfis` também (reaproveitando o mesmo fetch que `BotaoNovoUsuario` já faz — ambos os Server Components fazem a própria chamada, sem compartilhar estado, então duplico a chamada a `GET /perfis` em `PainelUsuarios`, igual ao padrão já usado pra `barbearias` nas duas funções). Repassa `perfis` pra `UsuariosTabela`.
- `UsuariosTabela.tsx`: recebe e repassa `perfis` pra `UsuarioAcoesBotoes`/`UsuarioFormEdicao`.
- `UsuarioFormEdicao`: novo estado `role`, inicializado com `user.role`; select de cargo igual ao do `NovoUsuarioModal` (mesmas opções, mesmo visual); `barbeariaId` só aparece/é exigido quando `role === "BARBEIRO"` (já existia a condição por `user.role`, passa a ser por `role` — o estado local, não a prop original, pra reagir à troca no próprio formulário). PATCH passa a enviar `role` também.

## 4. `docs/Dívidas.md` — duas seções
Estrutura final:
```md
## Dívidas Abertas

### DT-N. Título
- **Data**: ...
- **Origem**: ...
- **Descrição**: ...

## Dívidas Fechadas

### DT-N. Título
- **Data**: ...
- **Origem**: ...
- **Descrição**: ...
- **Data de fechamento**: ...
- **Resolução**: descrição técnica de como foi resolvida (ex.: referência à migration/commit)
```
- Identificadores `DT-N` continuam únicos e sequenciais no documento inteiro (não reiniciam por seção) — um item fechado mantém seu número original, só muda de seção.
- DT-1 (`BarbeariaUsuario` sem policy de DELETE) migra pra "Fechadas" com a policy do passo 1 como resolução.

## 5. Testes
- `user.service.spec.ts` (não existe ainda — criado nesta feature): casos cobrindo troca de cargo (BARBEIRO→ADMIN remove vínculo; ADMIN→BARBEIRO exige barbeariaId; BARBEIRO→BARBEIRO só troca barbearia; sem mudança de role não mexe no vínculo).
- Verificação manual da policy de DELETE contra o Postgres de dev (mesmo padrão usado nas verificações de RLS anteriores).
- Reexecutar suíte completa (web + api): lint, typecheck, test, build.
