# Relatório de validação: Visão de barbearia (agenda do barbeiro)

## Fidelidade ao plano

Tudo que estava no `plan.md` foi executado, nas 3 frentes combinadas, mais o incremento acordado depois:

1. **Rota `/barber`**: `web/app/(shell)/barber/page.tsx` e `web/app/(shell)/barber/ScheduleView.tsx` (navegação por dia/semana, sem chamada de API, área de conteúdo em placeholder). Entrada nova em `web/app/navItems.ts` com `permission: "schedule.read"`.
2. **Login**: `web/app/login/page.tsx` passou a buscar `/api/auth/me` após autenticar e decidir o destino por `permissions` (`home.admin` → `/admin`, `home.barber` → `/barber`, fallback `/admin`). Nenhuma checagem de `role`.
3. **Seed**: três permissões novas no catálogo (`schedule.read`, `home.admin`, `home.barber`). O loop de auto-grant do `ADMIN` foi mantido, só pulando chaves `home.*`; a atribuição de `home.*` por `role` passou a usar o helper compartilhado (ver incremento).
4. **Incremento** (acordado após a execução inicial):
   - `api/src/permission/assign-home-permission.ts` — helper único usado tanto pelo seed quanto pelo `UserService.create`, evitando duplicar a lógica de role → permissão `home.*`.
   - `UserService.create` passou a garantir `home.*` no profile certo a cada usuário novo criado pela API (o seed continua fazendo o mesmo para o admin inicial, já que este é criado fora do fluxo de `UserService.create`).
   - `GET /profiles` (`ProfileService.findAll`) filtra `home.*` tanto do catálogo quanto da lista de permissões de cada profile — essas chaves não aparecem nas telas de gestão (`/admin/profiles`, `/admin/permissions`). `/auth/me` não foi alterado e continua retornando `home.*` normalmente, pois é a fonte usada pelo login e pelo `ShellChrome`.

Além do que estava na spec original, dois pontos avulsos foram resolvidos durante a mesma janela de trabalho, fora do fluxo desta spec (autorizados pontualmente pelo dono do projeto): a rota raiz `/` virou pública (landing page, sem Link de navegação) e o guard genérico (`web/proxy.ts`) deixou de cobrir `/`, atuando só em `/api/*`.

## Segurança e integridade

- Nenhuma dependência nova instalada; stacks usadas são as já aprovadas em `DIRETRIZES.md`.
- Nenhum endpoint novo de API foi criado — conforme pedido explicitamente ("sem endpoints ainda").
- Nenhuma checagem de `role` entrou em código de autorização em runtime (guards, redirecionamento de login, filtro de navegação). A única leitura de `role` acontece dentro do helper de seed/criação de usuário, que é uma decisão de atribuição de dado (qual permissão semear), não um guard de acesso.
- O acesso atual do `ADMIN` a `barbershops.*`, `audit.read`, `users.*`, `profiles.*` continua intacto — o loop de auto-grant não foi removido, só passou a pular as 3 chaves novas de `home.*`.
- RLS não foi afetada: as chaves `home.*` nunca são lidas por nenhuma policy/guard, só pelo frontend.

## Testes e build

- **Backend** (`api/`): `npx tsc --noEmit` limpo; `npm run lint` (oxlint) sem apontamentos; `npm test` — 58/58 testes passando; `npm audit --omit=dev` — 0 vulnerabilidades.
- **Frontend** (`web/`): `npx tsc --noEmit` limpo; `npm run lint` (eslint) sem apontamentos; `npm test` — 69/69 testes passando; `npm run build` concluído com sucesso, incluindo a nova rota `/barber` na lista de rotas geradas; `npm audit --omit=dev` — 0 vulnerabilidades.

## Pendências (fora de escopo, conforme a spec)

- Marcação de horário de cliente (agendamento em si) — nenhum model ou endpoint de agendamento existe ainda.
- Cadastro de serviços/preços e horário de expediente do barbeiro.
- Qualquer tela de gestão de equipe pelo próprio barbeiro.

Essas ficam para specs futuras, como já definido em `spec.md`.
