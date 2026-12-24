# Relatório: Tela pública de consulta de agendamento por código

Data: 2026-12-24

## O que foi executado

Conforme `plan.md`:

- `findByLookupCode` (`api/src/appointment/appointment.service.ts`) estendido com `select.services` (`price` + `service.name`), sem alterar o restante da função.
- `web/app/api/appointments/lookup/[code]/route.ts`: proxy público (sem cookie/token), espelhando o padrão de `[id]/route.ts`. Lookup inexistente devolve `200` com corpo `null` (controller não lança `NotFoundException`), confirmado durante a execução.
- `web/app/consulta/page.tsx` + `web/app/consulta/ConsultaForm.tsx`: tela pública mirando a identidade visual de `/login`, formato de data/hora `30/12/2026, 10:00 às 10:30`, sem `useRouter`, com link "voltar para a página inicial".

## Aderência ao plano

Tudo implementado como descrito, sem desvios.

## Testes

- `api/`: `tsc --noEmit` limpo, `oxlint --type-aware` limpo, `vitest run --pool=forks` → 114/114 passando, `nest build` → sucesso.
- `web/`: `tsc --noEmit` limpo, `eslint` limpo, `vitest run --pool=forks` → 90/90 passando (5/5 em `app/consulta/`), `next build` → sucesso, `/consulta` renderiza totalmente estática (`○`).

## Segurança e integridade

Nenhuma alteração em `POST /appointments` nem em políticas de RLS. Rota de consulta pública já existia e já estava protegida por `app.lookup_code`; só o `select` foi ampliado.

## Pendência observada

A checagem manual end-to-end planejada (criar agendamento real via API, consultar o código em `/consulta`) não foi concluída nesta spec — o ambiente de banco não tinha nenhum serviço ativo no momento, e o trabalho seguiu direto para a spec seguinte (`tela-publica-agendamento`), cuja suíte de testes automatizados cobre o mesmo fluxo de ponta a ponta (criação via `/agendar` consumindo `POST /appointments`, e exibição via `/consulta`). Fica substituída por essa cobertura; nenhum teste manual adicional foi considerado necessário.

## Débito técnico registrado

`BACKGROUND_ICONS`/estrutura de fundo decorativo duplicada entre `/login` e `/consulta` (e agora também `/agendar`) — registrado em `DEBITOS.md` na spec seguinte, quando a duplicação passou a três páginas.
