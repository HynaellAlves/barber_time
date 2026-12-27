# Plano técnico — Remover criação de profiles pela aplicação

## API

1. **`api/src/profile/profile.controller.ts`** — remover o handler `@Post() create(...)` (linhas 22-32), inclusive a chamada a `this.auditService.recordProfile(..., 'CREATE', ...)` dentro dele. O import de `Post` do `@nestjs/common` continua necessário (usado em `@Post(':id/permissions')`), então não é removido.

2. **`api/src/profile/profile.service.ts`** — remover o método `create(data: { name: string; description: string })` (linhas 37-41).

3. **`api/src/seed.ts`** — remover a linha `{ key: 'profiles.create', description: 'Criar profiles de acesso.' }` de `PERMISSION_CATALOG`.

   Nuance confirmada: o loop de seed só faz `upsert` (`create`/`update` por `conflictOn`), nunca `delete`. Então essa remoção impede que a permissão volte a ser (re)garantida em deploys futuros, mas **não apaga** a linha `Permission` já existente no banco, nem o vínculo `ProfilePermission` já concedido ao profile ADMIN em produção. Como o endpoint que consumia essa permissão deixa de existir, ela passa a ficar órfã/sem uso — mesmo padrão de risco baixo já aceito no projeto (permissão viva mas sem rota que a exija). Não há necessidade de migration ou limpeza manual de dado para isso; fica fora do escopo desta spec.

4. **Guard `api/src/profile/profile-permission.guard.ts`** — não precisa de nenhuma alteração. A lógica é genérica (calcula a ação a partir do método HTTP e do path, não lista rotas por nome); com a rota de criação removida, simplesmente nenhuma requisição real vai mais cair no ramo `action === 'create'`. Mantém o guard reaproveitável caso uma rota de criação volte a existir no futuro.

5. **Mapeamento de auditoria (`api/prisma/manual-functions.sql`, função `app_permissions_for_audit`)** — a entrada `WHEN 'Profile:CREATE' THEN ARRAY['profiles.create']` fica órfã (nenhum código mais dispara um audit log de `Profile:CREATE`), mas é inofensiva — mesmo padrão de "função SQL manual com entrada sem uso" já aceito no projeto. Fora do escopo tocar nisso agora.

## Front-end (`web/`)

6. **`web/app/(shell)/admin/profiles/NewProfileModal.tsx`** — apagar o arquivo inteiro (não há nenhum outro uso dele no projeto além da página de perfis).

7. **`web/app/(shell)/admin/profiles/page.tsx`** — remover o import de `NewProfileModal` e a tag `<NewProfileModal />` do header da página, ajustando o layout do cabeçalho (`PageHeader` sozinho, sem precisar mais do `flex ... sm:justify-between` para encaixar um botão ao lado).

8. **`web/app/lib/permissionLabels.ts`** — remover a entrada `"profiles.create": "Criar profiles"` do mapa de rótulos (usado para exibir o catálogo de permissões de forma legível na tela de perfis).

## Testes

9. **`api/src/profile/profile.service.spec.ts`** — remover o `describe('ProfileService.create', ...)` e os dois testes dentro dele (linhas ~17-35), e o mock `perfilCreate`/stub de `Profile.create` associado, se não for usado por nenhum outro teste do arquivo (confirmar ao executar).

10. **`api/src/profile/profile-permission.guard.spec.ts`** — o teste `'exige profiles.create para POST /profiles'` (linha 25) continua válido como teste unitário do guard em isolamento (ele monta um `ExecutionContext` simulado manualmente, não depende da rota existir no controller) — **mantido sem alteração**, já que o guard em si não muda.

11. **`api/src/audit/audit.service.spec.ts`** — o teste `'recordProfile grava entity Profile'` (linha 66) testa o método genérico `AuditService.recordProfile`, que continua existindo (ainda usado por `assign`/`revoke`) — **mantido sem alteração**.

12. Rodar a suíte completa de `api/` e `web/` ao final para confirmar que nada mais depende do que foi removido (ex.: nenhum outro teste de front chama `/profiles` via POST de criação — já confirmado não existir `NewProfileModal.test.tsx`).

## `DEBITOS.md`

13. Atualizar a entrada "Checagem literal de `role` espalhada em guards/portas de entrada":
    - Incluir `public-booking.service.ts` (`findBarbers`) na lista de ocorrências — não estava listado originalmente, mas tem a mesma natureza das demais (identificado na análise desta sessão).
    - Acrescentar um parágrafo registrando a decisão tomada agora: como profiles passam a ser criados só via código/seed (não mais em runtime pela aplicação), o vetor de risco concreto (profile customizado criado por um admin, com `role` que não bate com `'BARBER'`/`'ADMIN'` literal) deixa de existir — deixando claro que isso é uma **mitigação aceita**, não a troca efetiva das checagens por permissão de catálogo, que continua em aberto caso o produto volte a precisar de profiles customizados em runtime no futuro.

## Fora do escopo (reafirmado)

- Nenhuma mudança nas checagens literais de `role` em si.
- Nenhuma mudança em atribuição/revogação de permissões (`assign`/`revoke` continuam como estão).
- Nenhuma mudança no modelo de dados (`Profile`, `Permission`, `ProfilePermission`) nem migration nova.
