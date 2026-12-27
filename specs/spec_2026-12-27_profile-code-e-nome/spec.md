# Separar código e nome no `Profile`

## Ideia central

O `Profile` (perfil de acesso) passa a ter três campos distintos: `code` (identificador técnico, hoje chamado `role`), `name` (nome em português, amigável, exibido nas telas) e `description` (já existe, mais verbosa, só para explicar o perfil). Hoje só existem `role` e `description` — o `role` cru (`ADMIN`/`BARBER`) é exibido diretamente na tela como se fosse o nome do perfil.

## Objetivo

Reestruturar `Profile` para separar esses três conceitos, e atualizar as telas de perfis para exibir o nome amigável em vez do código técnico.

## Necessidade

A tela de Perfis hoje mostra o valor cru de `role` como nome do perfil, o que não é amigável para quem administra o sistema. Separar `code` (técnico) de `name` (exibição) deixa mais claro, estruturalmente, qual campo é lido pelo código e qual é só para apresentação.

## Pontos afetados

- `contract.prisma`: renomear a coluna `role` do model `Profile` para `code` e adicionar uma coluna nova `name` (string, obrigatória). Precisa de migration.
- `api/src/seed.ts`: popular `name` nos dois profiles do catálogo (`ADMIN` → "Administrador", `BARBER` → "Barbeiro"), e ajustar as referências a `profile.role` para `profile.code`.
- Demais pontos do backend que leem `Profile.role` (ex. onde o profile é buscado por esse campo) ajustados para `Profile.code`.
- Front-end: `ProfilesTable.tsx` e `ProfileDetailModal.tsx` passam a exibir `profile.name` como destaque principal, mantendo `code` disponível mas não como nome.

## Fora do escopo

- O campo `User.role` (modelo `User`, sem relação de FK com `Profile`) não é afetado — continua como está, inclusive as checagens literais de `role` já documentadas em `DEBITOS.md`.
- Nenhuma mudança na capacidade de criar/editar profiles (já removida na spec anterior) nem na atribuição/revogação de permissões.
