# Spec — Editar barbearia

Data: 2026-12-13

## Ideia central

Adicionar a possibilidade de editar o nome de uma barbearia já cadastrada, seguindo o mesmo modelo de permissões granulares já implementado para usuários.

## Objetivo

Permitir que um usuário com a permissão correspondente edite o nome de uma barbearia pela tela de listagem.

## Necessidade

A tela de barbearias só permitia criar e listar; não havia forma de corrigir o nome de uma unidade já cadastrada sem acesso direto ao banco.

## Métodos (confirmado)

Reaproveitar a arquitetura de permissões granulares já existente: nova permissão `barbearias.editar` no catálogo, nova ação `PATCH` mapeada no `BarbeariaPermissaoGuard`, nova rota `PATCH /barbearias/:id`, proxy equivalente no frontend e botão de editar na listagem condicionado à permissão — mesmo padrão já usado em `usuarios.editar`.

## Pontos afetados

- `api/src/seed.ts`: nova permissão `barbearias.editar` no catálogo.
- `api/src/barbearia/barbearia-permissao.guard.ts`: mapeamento `PATCH` → `editar`.
- `api/src/barbearia/barbearia.controller.ts` e `barbearia.service.ts`: nova rota `PATCH /barbearias/:id`.
- `web/app/api/barbearias/[id]/route.ts`: novo proxy `PATCH`.
- `web/app/(shell)/admin/barbearias/BarbeariaAcoes.tsx`: novo componente com botão/modal de edição, condicionado a `useMe()?.permissoes`.

## Fora de escopo

- Remoção/desativação de barbearia (não solicitado).
- Qualquer outro campo além do `nome`.
