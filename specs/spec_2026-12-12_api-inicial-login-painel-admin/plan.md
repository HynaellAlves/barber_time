# Plano — Primeiras rotas da API, login com JWT/Argon2 e painel admin simples

Data de criação: 2026-12-12

## Decisões confirmadas

- Rotas de criação/listagem para `Barbearia` e `User`, sem edição/remoção.
- `POST /users` já recebe `barbeariaId` (quando `role = BARBEIRO`) e cria o vínculo em `BarbeariaUsuario` na mesma operação.
- Senha hasheada com **Argon2**.
- Login (`POST /auth/login`) emite **JWT** e registra em nova tabela `Sessao`. Expiração do token: **7 dias**.
- Nenhuma rota exige o JWT ainda (proteção fica para demanda futura).
- `Sessao` tem campo virtual de volta em `User` (`sessoes Sessao[]`) — não gera coluna no banco, só permite consulta via Prisma.
- Painel simples no `web`, sem tela de login (login testável só via API por agora).

## Passos de execução

### 1. Atualizar `api/prisma/schema.prisma`

Adicionar:

```prisma
model Sessao {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id])
}
```

E em `User`, adicionar o campo virtual:
```prisma
sessoes Sessao[]
```

Rodar `npx prisma migrate dev --name add_sessao` para aplicar no banco do Render.

### 2. Instalar dependências no `api`

- `npm install argon2 --workspace=api`
- `npm install @nestjs/jwt --workspace=api`

### 3. Variáveis de ambiente

Adicionar a `api/.env` e `api/.env.example`:
- `JWT_SECRET` (placeholder em `.env.example`; valor real gerado localmente em `.env`)
- `JWT_EXPIRES_IN=7d`

### 4. Módulo `Barbearia` (`api/src/barbearia/`)

- `barbearia.service.ts`: métodos `create({ nome })` e `findAll()`.
- `barbearia.controller.ts`: `POST /barbearias`, `GET /barbearias`.
- `barbearia.module.ts`.

### 5. Módulo `User` (`api/src/user/`)

- `user.service.ts`:
  - `create({ nome, role, email, senha, barbeariaId? })`:
    - Valida: se `role = BARBEIRO`, `barbeariaId` é obrigatório; se `role = ADMIN`, `barbeariaId` é ignorado/rejeitado.
    - Hasheia `senha` com `argon2.hash`.
    - Cria `User` + `Credencial` (e `BarbeariaUsuario` se barbeiro) numa transação Prisma (`prisma.$transaction`).
  - `findAll()`: lista `User` com a `Credencial` (sem o campo `senha` na resposta) e o vínculo de barbearia, se houver.
- `user.controller.ts`: `POST /users`, `GET /users`.
- `user.module.ts`.

### 6. Módulo `Auth` (`api/src/auth/`)

- `auth.service.ts`:
  - `login({ email, senha })`: busca `Credencial` pelo email (incluindo o `User` relacionado), verifica a senha com `argon2.verify`, assina um JWT (payload `{ userId, role }`, expiração `JWT_EXPIRES_IN`), cria um registro em `Sessao` com o token e `expiresAt`, retorna `{ token }`.
- `auth.controller.ts`: `POST /auth/login`.
- `auth.module.ts`, usando `JwtModule` do `@nestjs/jwt` configurado com `JWT_SECRET`.

### 7. Registrar os novos módulos em `api/src/app.module.ts`.

### 8. Painel simples no `web`

- Nova página `web/app/admin/page.tsx` (client component):
  - Formulário de criar barbearia (campo `nome`) + lista das barbearias existentes.
  - Formulário de criar usuário (`nome`, seletor de `role`, `email`, `senha`, e campo de barbearia — visível só quando `role = BARBEIRO`) + lista dos usuários existentes.
  - Chamadas via `fetch` para `NEXT_PUBLIC_API_URL` (já configurado).

## Critério de conclusão

- Migration de `Sessao` aplicada no banco do Render.
- Rotas `POST`/`GET` de `Barbearia` e `User` funcionando, com senha hasheada e vínculo de barbearia criado quando aplicável.
- `POST /auth/login` retornando um JWT válido e criando o registro em `Sessao`.
- Painel no `web` permitindo criar e listar barbearias e usuários através da API.
- Nenhuma senha em texto puro em nenhum momento (nem no banco, nem na resposta da API).
