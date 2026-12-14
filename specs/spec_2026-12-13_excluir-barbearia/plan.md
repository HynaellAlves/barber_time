# Plano — Excluir barbearia (hard delete)

## 1. Schema (`api/prisma/schema.prisma`)
```prisma
model BarbeariaUsuario {
  ...
  barbearia Barbearia @relation(fields: [barbeariaId], references: [id], onDelete: Cascade)
  ...
}
```
Rodar `npx prisma migrate dev --name barbearia_usuario_cascade_delete`.

## 2. API
- `api/src/seed.ts`: adicionar `{ chave: 'barbearias.excluir', descricao: 'Excluir barbearias.' }` ao `CATALOGO_PERMISSOES`.
- `api/src/barbearia/barbearia.service.ts`: adicionar
  ```ts
  remove(id: string) {
    return this.prisma.barbearia.delete({ where: { id } });
  }
  ```
- `api/src/barbearia/barbearia.controller.ts`: adicionar
  ```ts
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.barbeariaService.remove(id);
  }
  ```
  (import `Delete` de `@nestjs/common`)
- `api/src/barbearia/barbearia-permissao.guard.ts`: adicionar `DELETE: 'excluir'` ao `ACAO_POR_METODO`.

## 3. Frontend
- `web/app/api/barbearias/[id]/route.ts`: adicionar handler `DELETE` (proxy para a API).
- `web/app/(shell)/admin/barbearias/BarbeariaAcoes.tsx` (`BarbeariaAcoesBotoes`):
  - novo prop `onFechar: () => void`.
  - estado `excluindo`, `confirmandoExcluir`.
  - função `excluir()`: `DELETE /api/barbearias/${barbearia.id}` → sucesso: toast, `router.refresh()`, `onFechar()`. Erro: toast, reset estado.
  - botão `Button variant="danger" icon={Trash2}` "Excluir", gated por `me?.permissoes.includes("barbearias.excluir")`.
  - `ConfirmModal` com `icon={Trash2}`.
- `web/app/(shell)/admin/barbearias/BarbeariasTabela.tsx`: passar `onFechar={() => setSelecionado(null)}` para `BarbeariaAcoesBotoes`.

## 4. Validação (Etapa 5)
- `npm run build` (api e web), `npm test` (api), `npm audit --omit=dev` (ambos).
- Teste manual: excluir barbearia com e sem usuário vinculado; permissão ausente → 403.
