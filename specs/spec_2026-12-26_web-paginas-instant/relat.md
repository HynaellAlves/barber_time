# Relatório de validação — Silenciar aviso "instant" do Next 16

## O que foi planejado vs. o que foi feito

Executado exatamente conforme `plan.md`:

- `web/app/(shell)/layout.tsx`: adicionado `export const instant = false;`, cobrindo todas as rotas administrativas listadas no débito num só lugar, em vez de repetir em cada `page.tsx`.
- `DEBITOS.md`: item "Web — nenhuma página é 'instant' (Cache Components / Next 16)" removido.

Nenhum desvio do plano.

## Testes

- Web: `npx tsc --noEmit` limpo; `npx vitest run` → **123/123 passando, 24 arquivos**.
- API: não afetada (sem mudança de backend) — não executada novamente.

## Segurança, quebras e vulnerabilidades

- `instant = false` só afeta validação de dev (dev overlay/build), sem efeito em runtime/produção.
- Sem mudança de contrato, RLS, API ou dependências.
- Não afeta rotas fora do grupo `(shell)` (`/login`, `/consulta`, `/agendar`).

## Nota

A solução "de verdade" (adotar `<Suspense>`/`"use cache"` pra tornar a navegação realmente instantânea) permanece fora de escopo, como já estava explícito no débito original — só o caminho mínimo foi escolhido e implementado aqui.

## Conclusão

Demanda concluída conforme planejado, sem achados pendentes.
