# Spec — Select de cargo/perfil no modal de editar usuário

## Objetivo
Permitir trocar o cargo (`role`) de um usuário existente pelo modal de edição em `/admin/usuarios`, hoje só possível na criação. Isso inclui lidar corretamente com o vínculo `BarbeariaUsuario` quando o cargo muda de/para `BARBEIRO`.

## Estado atual (investigado)
- `UsuarioFormEdicao` (web) já edita nome/email/barbearia, mas não expõe `role`.
- `NovoUsuarioModal` já recebe a lista de `perfis` (via `page.tsx`, que busca `GET /perfis` e filtra os ativos) — a tela de usuários **já tem** essa lista disponível, só não repassa pro modal de edição.
- `UserService.update` (api) não aceita `role` hoje; `UpdateUserInput` só tem `nome?`, `email?`, `barbeariaId?`.
- `BarbeariaUsuario` não tem `deletedAt` — é hard delete mesmo, sem soft-delete.
- `BarbeariaUsuario` tem RLS habilitado com policies de SELECT/INSERT/UPDATE, mas **sem policy de DELETE** (dívida técnica DT-1 em `docs/Dívidas.md`) — um `DELETE` executado pela API hoje afetaria 0 linhas silenciosamente.

## Escopo
1. **Web**: `UsuarioFormEdicao` ganha um select de cargo (mesmo padrão visual do `NovoUsuarioModal`), inicializado com `user.role`. `page.tsx` passa a repassar a lista de `perfis` pra `UsuariosTabela` → `UsuarioAcoes`.
2. **API**: `UserService.update` passa a aceitar `role?: string`, com a mesma validação já usada em `create`:
   - `role === 'BARBEIRO'` exige `barbeariaId`.
   - `role === 'ADMIN'` não pode ter `barbeariaId`.
   - Se o cargo mudar e deixar de ser `BARBEIRO`, o vínculo existente em `BarbeariaUsuario` é removido (hard delete) automaticamente.
   - Se o cargo virar `BARBEIRO` (vindo de outro cargo) e `barbeariaId` não for informado, erro de validação (mesma mensagem já usada em `create`).
3. **RLS**: nova migration adicionando a policy de DELETE em `BarbeariaUsuario`, exigindo `usuarios.editar` (mesma permissão que já rege o UPDATE desse vínculo).
4. **`docs/Dívidas.md`**: reestruturado em duas seções — **Dívidas Abertas** e **Dívidas Fechadas** (formato definido pelo dono do projeto, a detalhar na Etapa 2). DT-1 migra pra "Fechadas" uma vez que a policy de DELETE existir.

## Fora de escopo
- Impedir um usuário de trocar o próprio cargo (sem checagem de auto-edição aqui).
- Qualquer outra reestruturação do arquivo de dívidas além do que for pedido.
