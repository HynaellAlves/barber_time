# Relatório — Etapa 5 (Varredura e Validação)

Data: 2026-12-16

## Fidelidade plano vs. implementação

Implementado conforme `plan.md`:
- `web/app/components/modalSomenteLeituraContext.ts` — contexto neutro + `useSomenteLeitura()`, exatamente como especificado.
- `web/app/components/Modal.tsx` — casca + `Modal.Cabecalho`/`Corpo`/`Rodape`/`Avisos` num único arquivo; ícone fixo por variante (`Plus`/`Pencil`/nenhum); `Avisos` com cor/ícone por `tipo` (`erro`/`info`), esmaecido só na caixa.
- `web/app/components/Input.tsx` — 8 variantes com o contrato de props comum; `InputSenha` com alternância mostrar/ocultar e nunca exibida em modo leitura; `InputCpf` só mascara visualmente, sem validar dígito verificador.
- `web/app/lib/formatadores/numero.ts` e `texto.ts` (reservado) — conforme plano, sem dependências novas.
- Testes: `formatadores/numero.test.ts`, `Modal.test.tsx`, `Input.test.tsx` cobrindo os casos previstos.
- Nenhum arquivo existente foi alterado por esta demanda (migração de telas e `ConfirmModal` ficam fora de escopo, como combinado).

**Desvios do plano, confirmados diretamente pelo dono do projeto após a Etapa 4 inicial** (ajustes de comportamento de máscara, não de arquitetura):
- `InputTelefone` e `InputCpf`: o plano previa mascarar o valor a cada tecla digitada. Por pedido do dono, passaram a só aplicar a formatação quando o valor atinge o tamanho final do campo (10/11 dígitos para telefone, 11 para CPF); enquanto incompleto, exibem os dígitos crus.
- `InputNumero` e `InputMoeda`: o plano previa formatação a cada tecla (`formatarNumero`/`formatarMoeda` aplicados ao valor digitado). Por pedido do dono, essa formatação em tempo real foi removida — ambos viraram campos comuns. `InputMoeda` passou a exibir "R$" como texto fixo ao lado do campo (fora dele), em vez de formatar o valor dentro do input.
- Esses desvios foram aplicados e validados nesta mesma sessão, com os testes correspondentes atualizados.

Nenhum outro desvio identificado.

## Segurança e integridade

- `npm audit --omit=dev` (pasta `web/`): **0 vulnerabilidades**.
- Nenhuma dependência nova adicionada (`package.json` inalterado: `lucide-react`, `next`, `react`, `react-dom`).
- Toda formatação (CPF, telefone, moeda, número) é implementada manualmente, sem bibliotecas externas, conforme `DIRETRIZES.md`.

## Testes e build

- `npx tsc --noEmit`: sem erros.
- `npm run lint`: sem problemas.
- `npx vitest run`: **61/61 testes passando (13 arquivos)**.
- `npm run build`: build de produção concluído com sucesso (18/18 páginas estáticas geradas, sem erros de compilação).

## Pendências para commit (fora desta demanda, mas presentes na árvore de trabalho)

Dois ajustes de UI anteriores a esta demanda seguem não commitados:
- `web/app/(shell)/admin/PainelInicial.tsx` (`max-w-5xl` → `max-w-6xl`, para caber os 5 cards numa linha).
- `web/app/components/StatCard.tsx` (adição de `max-w-xs`).

## Conclusão

Etapa 5 concluída. Implementação fiel ao plano, com os dois desvios de comportamento de máscara acima — já confirmados pelo dono e validados por teste. Pronto para commit, mediante confirmação do dono.
