# Spec — Primeiro schema Prisma (Admin, Barbearia, Barbeiro) e primeira migration

Data de criação: 2026-12-12

## Objetivo

Criar o primeiro schema do Prisma com as tabelas principais do modelo de negócio, e rodar a primeira migration no banco PostgreSQL do Render:

- **Admin:** nível da plataforma (global, único tipo de admin existente). Tem login (email/senha). É quem cria barbearias e vincula barbeiros a elas.
- **Barbearia:** organização/registro, sem login próprio. Criada pelo Admin da plataforma.
- **Barbeiro:** profissional vinculado a uma barbearia. Tem login (email/senha).

## Necessidade

O projeto ainda não tem nenhuma tabela definida. Esse é o ponto de partida do modelo de dados, cobrindo o lado de gestão do sistema (admin da plataforma + barbearias + barbeiros). O modelo de cliente/agendamento e de permissões/papéis entre barbeiros fica para demandas futuras.

## Pontos afetados

- `api/prisma/schema.prisma`: adição dos models `Admin`, `Barbearia` e `Barbeiro`.
- Primeira migration do Prisma, aplicada no banco PostgreSQL do Render.

## Stacks envolvidas

- Prisma 7 (ORM).
- PostgreSQL (Render).
