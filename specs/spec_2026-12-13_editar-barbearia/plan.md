# Plano técnico — Editar barbearia

Data: 2026-12-13

## API

- `BarbeariaPermissaoGuard`: adicionar `PATCH: 'editar'` ao mapa `ACAO_POR_METODO`.
- `BarbeariaController`: nova rota `@Patch(':id') update(@Param('id') id, @Body() body: { nome: string })`.
- `BarbeariaService`: `update(id, data)` → `prisma.barbearia.update({ where: { id }, data })`.
- `seed.ts`: adicionar `{ chave: 'barbearias.editar', descricao: 'Editar barbearias.' }` ao `CATALOGO_PERMISSOES`; rodar o seed para conceder ao admin existente.

Nenhuma migration de schema necessária (sem novos campos/tabelas).

## Frontend

- Novo proxy `web/app/api/barbearias/[id]/route.ts` com handler `PATCH`, mesmo padrão dos demais proxies (lê cookie, repassa para a API).
- Novo componente `web/app/(shell)/admin/barbearias/BarbeariaAcoes.tsx` (client), recebendo a barbearia via prop, com botão de editar visível só se `useMe()?.permissoes.includes("barbearias.editar")`, modal com campo único `nome`, `router.refresh()` após salvar.
- `barbearias/page.tsx`: renderiza `<BarbeariaAcoes barbearia={b} />` ao lado de cada item da lista.

## Validação

- `npm run build` na API e no frontend.
- `npm test` na API.
