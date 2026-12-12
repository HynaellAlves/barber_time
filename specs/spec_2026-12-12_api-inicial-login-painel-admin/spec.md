# Spec — Primeiras rotas da API, login com JWT/Argon2 e painel admin simples

Data de criação: 2026-12-12

## Objetivo

- **API (`api`):** criar as primeiras rotas de cadastro (criação + listagem, sem edição/remoção ainda) para `Barbearia` e `User` (admin/barbeiro, com `Credencial`). Senha da credencial com hash via **Argon2**. Criar rota de **login** (email/senha) que valida a credencial e emite um **JWT**, registrando a sessão numa nova tabela `Sessao`.
- **Web:** criar uma interface simples — painel interno do admin da plataforma — para cadastrar barbearias e usuários, consumindo a API.

## Necessidade

O banco de dados já existe (`User`, `Credencial`, `Barbearia`, `BarbeariaUsuario`), mas nada ainda expõe essas operações via API, nem existe uma forma visual de usá-las. É hora de criar o primeiro fluxo funcional do sistema: cadastro de barbearias/usuários e login.

## Pontos afetados

- `api/prisma/schema.prisma`: adição do model `Sessao`.
- `api/src/`: novos módulos Nest para `Barbearia`, `User` (criação/listagem) e `Auth` (login).
- `web/`: nova página/painel simples de administração, com formulários e listas consumindo a API.

## Escopo confirmado

- Rotas de criação e listagem para `Barbearia` e `User` — **sem edição/remoção** nesta demanda.
- Rotas de criação/listagem **sem proteção de autenticação** por enquanto — só a rota de login existe; nenhuma outra rota valida o JWT ainda (isso fica para uma demanda futura).
- Login: email/senha → valida contra `Credencial` (hash Argon2) → emite JWT e registra em `Sessao`.
- Interface simples no `web`: painel interno, uso do admin da plataforma.

## Stacks envolvidas

- NestJS, Prisma (já em uso).
- Argon2 (hash de senha) — nova dependência no `api`.
- JWT (emissão de token) — nova dependência no `api`.
- Next.js (já em uso) para o painel.
