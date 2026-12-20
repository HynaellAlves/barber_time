# Plano técnico: Visão de barbearia (agenda do barbeiro)

## Escopo desta execução

Apenas o lado de UI/frontend, ligado por permissão, sem nenhum endpoint novo de API. A tela de agenda é estrutural: navegação por dia/semana, sem buscar ou exibir agendamentos reais (não há model de agendamento ainda).

A única alteração fora do frontend é a permissão em si, que precisa existir no catálogo para a checagem de acesso funcionar com dados reais — isso é seed/dado de catálogo, não um endpoint novo.

## 1. Novas permissões

Adicionar três chaves em `PERMISSION_CATALOG` (`api/src/seed.ts`):

- `schedule.read` — "Ver a agenda e os agendamentos do barbeiro." Controla o acesso à tela `/barber`.
- `home.admin` — "Direciona o login para o painel administrativo." Usada só pelo frontend para decidir o destino pós-login do ADMIN.
- `home.barber` — "Direciona o login para a agenda do barbeiro." Mesma ideia, para o BARBER.

### Ajuste pontual no seed (mantendo o loop atual)

O loop existente, que dá automaticamente todas as permissões do catálogo ao profile `ADMIN`, é mantido como está — mas passa a pular as chaves que começam com `home.` (essas nunca entram no auto-grant genérico):

```ts
for (const permission of permissions) {
  if (permission.key.startsWith('home.')) continue;
  await prisma.profilePermission.upsert({ /* ...como já é hoje... */ });
}
```

Logo depois, um bloco à parte itera sobre todos os profiles e decide a permissão `home.*` certa a partir do `role` de cada um (checagem interna do script de seed, não um guard de runtime):

```ts
const profiles = await prisma.profile.findMany();

for (const profile of profiles) {
  const homeKey = profile.role === 'ADMIN' ? 'home.admin' : profile.role === 'BARBER' ? 'home.barber' : null;
  if (!homeKey) continue;

  const permission = await prisma.permission.findUniqueOrThrow({ where: { key: homeKey } });
  await prisma.profilePermission.upsert({
    where: { profileId_permissionId: { profileId: profile.id, permissionId: permission.id } },
    update: {},
    create: { profileId: profile.id, permissionId: permission.id },
  });
}

const barberProfile = profiles.find((p) => p.role === 'BARBER');
if (barberProfile) {
  const schedulePermission = await prisma.permission.findUniqueOrThrow({ where: { key: 'schedule.read' } });
  await prisma.profilePermission.upsert({
    where: { profileId_permissionId: { profileId: barberProfile.id, permissionId: schedulePermission.id } },
    update: {},
    create: { profileId: barberProfile.id, permissionId: schedulePermission.id },
  });
}
```

## 2. Redirecionamento pós-login (frontend)

Em `web/app/login/page.tsx`, após o POST em `/api/auth/login` ter sucesso, buscar `/api/auth/me` para ler `permissions` e decidir o destino:

- Se tiver `home.admin` → `/admin`.
- Senão, se tiver `home.barber` → `/barber`.
- Senão (nenhuma das duas) → mantém `/admin` como fallback atual, já que hoje só existem esses dois destinos possíveis.

Nenhuma checagem de `role` entra nessa decisão — só `permissions`, como em todo o resto do sistema.

## 3. Rota base do barbeiro (frontend)

Estrutura espelhando `/admin`, reaproveitando o layout, `AuthGate` e `ShellChrome` já existentes em `web/app/(shell)/` (login, tema, menu de conta e navegação lateral já funcionam para qualquer usuário autenticado, independente do profile):

- `web/app/(shell)/barber/page.tsx` — página `/barber`, ponto de entrada da área do barbeiro (mesmo papel que `admin/page.tsx` tem para `/admin`).
- `web/app/(shell)/barber/ScheduleView.tsx` — componente client com a navegação de dia/semana (estado local: data/semana selecionada, botões de avançar/voltar, cabeçalho mostrando o período atual). Sem chamada de API; a área de conteúdo da agenda fica vazia/placeholder ("Nenhum agendamento ainda" ou similar), pronta para receber os dados reais quando o endpoint existir.

## 4. Navegação

- Adicionar uma entrada em `web/app/navItems.ts` apontando para `/barber`, com `permission: "schedule.read"`, ícone `Calendar` (lucide-react, já na stack). Como `ShellChrome` já filtra os itens de `NAV_ITEMS` pela permissão do usuário logado (`me?.permissions.includes(tab.permission)`), isso é suficiente para a aba só aparecer para quem tem a permissão — sem nenhuma checagem de `role` em código.

## 5. Fora de escopo (reforçando a spec)

- Nenhum endpoint novo em `api/src/`.
- Nenhuma leitura/gravação de agendamento real.
- Nenhuma tela de serviços, preços ou horário de expediente.

## Ordem de execução (frentes)

A execução é dividida em 3 frentes sequenciais, cada uma validada (typecheck/lint/testes) antes de seguir para a próxima:

1. **Rota `/barber`**: `web/app/(shell)/barber/page.tsx`, `web/app/(shell)/barber/ScheduleView.tsx` e a nova entrada em `web/app/navItems.ts`. Nesta frente a permissão `schedule.read` ainda não existe no seed — a tela fica pronta no código, mas só fica navegável de fato depois da frente 3.
2. **Login**: redirecionamento pós-login por permissão em `web/app/login/page.tsx` (seção 2).
3. **Seed**: as 3 novas permissões e o ajuste do loop/atribuição por `role` em `api/src/seed.ts` (seção 1) — por último, pois é o que efetivamente ativa o acesso de ponta a ponta.

## Incremento: ocultar home.* da gestão e atribuir no create de usuários

Depois da execução inicial, surgiu um ajuste:

- As permissões `home.*` não devem aparecer na gestão de permissões do admin (tela `/admin/profiles` e `/admin/permissions`, alimentadas por `GET /profiles`). Elas são um detalhe de roteamento pós-login, não algo que um admin deveria poder atribuir/revogar manualmente feito as demais.
- `GET /profiles` (`ProfileService.findAll`) passa a filtrar `home.*` tanto do `catalog` quanto da lista `permissions` de cada profile retornado.
- `/auth/me` **continua** retornando `home.*` normalmente (não é afetado) — é essa resposta que o login e o `ShellChrome` usam para decidir redirecionamento e navegação.
- A atribuição de `home.*` ao profile correto por `role` passa a acontecer em dois lugares, não só no seed:
  - **Seed** (`api/src/seed.ts`): mantido como está — é o único fluxo que cria o usuário ADMIN inicial, fora do `UserService.create`.
  - **`UserService.create`** (`api/src/user/user.service.ts`): ao criar um usuário novo pela API, garante (upsert idempotente) que o profile correspondente ao `role` escolhido tenha a permissão `home.*` certa, usando a mesma lógica (`role === 'ADMIN' → home.admin`, `role === 'BARBER' → home.barber`).
- Para não duplicar a lógica entre `seed.ts` e `user.service.ts`, ela é extraída para uma função compartilhada em `api/src/permission/assign-home-permission.ts`, recebendo o client Prisma (ou uma transação), o `profileId` e o `role`, e devolvendo sem-op se o `role` não mapear para nenhuma chave `home.*`.

### Arquivos afetados (incremento)

- `api/src/permission/assign-home-permission.ts` (novo, helper compartilhado).
- `api/src/seed.ts` (passa a usar o helper, em vez da lógica inline).
- `api/src/user/user.service.ts` (`create` passa a chamar o helper depois de criar o usuário).
- `api/src/profile/profile.service.ts` (`findAll` filtra `home.*` do `catalog` e de `profile.permissions`).

## Arquivos afetados

- `api/src/seed.ts` (3 novas permissões + atribuição explícita por profile, substituindo o auto-grant total do ADMIN).
- `web/app/navItems.ts` (nova entrada de navegação).
- `web/app/(shell)/barber/page.tsx` (novo).
- `web/app/(shell)/barber/ScheduleView.tsx` (novo).
- `web/app/login/page.tsx` (redirecionamento pós-login por permissão).
