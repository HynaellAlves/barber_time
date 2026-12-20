# Plano técnico: Visão de barbearia (agenda do barbeiro)

## Escopo desta execução

Apenas o lado de UI/frontend, ligado por permissão, sem nenhum endpoint novo de API. A tela de agenda é estrutural: navegação por dia/semana, sem buscar ou exibir agendamentos reais (não há model de agendamento ainda).

A única alteração fora do frontend é a permissão em si, que precisa existir no catálogo para a checagem de acesso funcionar com dados reais — isso é seed/dado de catálogo, não um endpoint novo.

## 1. Nova permissão

- Adicionar a chave `schedule.read` (descrição: "Acessar a agenda do barbeiro.") em `PERMISSION_CATALOG` (`api/src/seed.ts`).
- O profile `ADMIN` já recebe automaticamente todas as permissões do catálogo (loop existente no seed) — nada a mudar ali.
- O profile `BARBER` hoje não recebe nenhuma permissão no seed. Adicionar um bloco específico que garante `schedule.read` para o profile `BARBER` (mesmo padrão de `upsert` em `ProfilePermission` já usado para o ADMIN, mas restrito a essa permissão).

## 2. Rota base do barbeiro (frontend)

Estrutura espelhando `/admin`, reaproveitando o layout, `AuthGate` e `ShellChrome` já existentes em `web/app/(shell)/` (login, tema, menu de conta e navegação lateral já funcionam para qualquer usuário autenticado, independente do profile):

- `web/app/(shell)/barber/page.tsx` — página `/barber`, ponto de entrada da área do barbeiro (mesmo papel que `admin/page.tsx` tem para `/admin`).
- `web/app/(shell)/barber/ScheduleView.tsx` — componente client com a navegação de dia/semana (estado local: data/semana selecionada, botões de avançar/voltar, cabeçalho mostrando o período atual). Sem chamada de API; a área de conteúdo da agenda fica vazia/placeholder ("Nenhum agendamento ainda" ou similar), pronta para receber os dados reais quando o endpoint existir.

## 3. Navegação

- Adicionar uma entrada em `web/app/navItems.ts` apontando para `/barber`, com `permission: "schedule.read"`, ícone `Calendar` (lucide-react, já na stack). Como `ShellChrome` já filtra os itens de `NAV_ITEMS` pela permissão do usuário logado (`me?.permissions.includes(tab.permission)`), isso é suficiente para a aba só aparecer para quem tem a permissão — sem nenhuma checagem de `role` em código.

## 4. Fora de escopo (reforçando a spec)

- Nenhum endpoint novo em `api/src/`.
- Nenhuma leitura/gravação de agendamento real.
- Nenhuma tela de serviços, preços ou horário de expediente.

## Arquivos afetados

- `api/src/seed.ts` (nova permissão + atribuição ao profile `BARBER`).
- `web/app/navItems.ts` (nova entrada de navegação).
- `web/app/(shell)/barber/page.tsx` (novo).
- `web/app/(shell)/barber/ScheduleView.tsx` (novo).
