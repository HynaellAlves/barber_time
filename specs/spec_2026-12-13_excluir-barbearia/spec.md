# Spec — Excluir barbearia (hard delete)

## Objetivo
Permitir excluir definitivamente uma barbearia da lista, na tela de Barbearias.

## Contexto / decisão
- `Barbearia` não possui `desactiveAt` nem necessidade de reativação: a exclusão é definitiva (hard delete), diferente do padrão de desativar/reativar usado em `User`.
- Hoje `BarbeariaUsuario` (tabela de vínculo barbearia↔usuário) não define `onDelete`, o que bloquearia (`Restrict`) a exclusão de uma barbearia com barbeiros vinculados.
- `User` não possui coluna `barbeariaId` própria — o vínculo existe só via `BarbeariaUsuario`. Não há nada para "setar null" no usuário.

## Decisão confirmada com o usuário
- Ao excluir a barbearia, os vínculos (`BarbeariaUsuario`) dela são apagados em cascata (`onDelete: Cascade` no schema).
- O usuário vinculado não é excluído, apenas fica sem barbearia (mesmo estado que hoje ocorre quando não há vínculo).

## Escopo
1. **Schema**: adicionar `onDelete: Cascade` na relação `BarbeariaUsuario.barbearia`, gerar migration.
2. **API**:
   - Nova permissão `barbearias.excluir` no catálogo (seed).
   - `BarbeariaService.remove(id)`: `prisma.barbearia.delete({ where: { id } })`.
   - `BarbeariaController`: `@Delete(':id')`.
   - `BarbeariaPermissaoGuard`: mapear `DELETE` → ação `excluir`.
3. **Frontend**:
   - Proxy `DELETE /api/barbearias/[id]`.
   - `BarbeariaAcoesBotoes`: botão "Excluir" (ação de impacto, não edição) com `ConfirmModal` de confirmação, ícone sugerido `Trash2`.
   - Ao concluir com sucesso: fechar o `DetailModal` (ação de impacto) e `router.refresh()`.
   - Gate por `me?.permissoes.includes("barbearias.excluir")`.

## Fora de escopo
- Qualquer soft-delete/reativação de barbearia (não existe esse conceito aqui).
- Exclusão em massa.
