# Plano — Login com sessão e proteção de rotas

Data de criação: 2026-12-12

## Decisão de escopo explicitamente confirmada

Apenas a rota `/` do `web` fica protegida por sessão nesta demanda. `/admin` **permanece acessível sem login** por decisão explícita do dono do projeto, mesmo sendo onde ficam os formulários administrativos. Isso é uma escolha consciente, não um gap esquecido.

## Achado da Etapa 3 (verificação de segurança)

O logout original (apagar só o cookie no navegador) deixaria o JWT válido na API até a expiração natural (7 dias), mesmo após o usuário sair. Corrigido com soft delete: a tabela `Sessao` ganha uma coluna `deletedAt`, o logout marca essa coluna em vez de apagar a linha, e o Guard da API passa a checar se a sessão correspondente ao token ainda existe e não está marcada como deletada.

## Passos de execução

### 0. API — Schema: soft delete em `Sessao`

- `api/prisma/schema.prisma`: adicionar `deletedAt DateTime?` ao model `Sessao`.
- Rodar `npx prisma migrate dev --name add_sessao_deleted_at --config prisma7.config.ts` para gerar e aplicar a migration no banco do Render.

### 1. API (Nest) — Guard de autenticação

- `api/src/auth/jwt-auth.guard.ts`: `CanActivate` que lê o header `Authorization: Bearer <token>`, verifica com `JwtService.verifyAsync`. Com o token válido, consulta `prisma.sessao.findUnique({ where: { token } })`: se não existir ou `deletedAt` estiver preenchido, `UnauthorizedException`. Caso contrário, anexa o payload decodificado em `request.user`. Sem header ou token inválido → `UnauthorizedException`.
- `api/src/auth/auth.module.ts`: adicionar `exports: [JwtModule]` para o Guard poder ser usado em outros módulos.
- `api/src/barbearia/barbearia.module.ts` e `api/src/user/user.module.ts`: importar `AuthModule`.
- `api/src/barbearia/barbearia.controller.ts` e `api/src/user/user.controller.ts`: `@UseGuards(JwtAuthGuard)` no nível da classe.
- `/auth/login` continua público (controller próprio, sem o Guard).

### 1.1. API — endpoint de logout

- `api/src/auth/auth.service.ts`: método `logout(token)` que faz `prisma.sessao.update({ where: { token }, data: { deletedAt: new Date() } })`.
- `api/src/auth/auth.controller.ts`: `POST /auth/logout`, protegido pelo `JwtAuthGuard`, lê o token do header `Authorization` e chama `authService.logout(token)`.

### 2. Web — Route Handlers de login/logout

- `web/app/api/auth/login/route.ts` (novo): recebe `{ email, senha }`, chama `POST {API_URL}/auth/login`. Em caso de sucesso, grava o token recebido num cookie **HttpOnly** (`Set-Cookie: token=...; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`) e retorna `{ ok: true }` (sem expor o token ao JS do navegador). Em caso de falha, repassa o status/mensagem de erro da API.
- `web/app/api/auth/logout/route.ts` (novo): lê o cookie `token`, chama `POST {API_URL}/auth/logout` com `Authorization: Bearer <token>` (marca a sessão como deletada no banco), depois limpa o cookie (`Max-Age=0`) e retorna `{ ok: true }`.

### 3. Web — página de login

- `web/app/login/page.tsx` (novo, client component): formulário de email/senha, chama `POST /api/auth/login`; em caso de sucesso, redireciona para `/`; em caso de erro, mostra a mensagem.

### 4. Web — proteção da rota `/`

- `web/middleware.ts` (novo): intercepta requisições para `/`; se o cookie `token` não existir, redireciona para `/login`. Usa `matcher: ["/"]` para não afetar `/admin`, `/login` nem `/api/*`.

### 5. Web — Route Handlers existentes passam a enviar o token

- `web/app/api/barbearias/route.ts` e `web/app/api/users/route.ts`: ler o cookie `token` da requisição recebida e repassá-lo como header `Authorization: Bearer <token>` na chamada à API Nest. Sem o cookie, essas rotas retornam `401` sem chamar a API (evita round-trip desnecessário).

### 6. Logout no painel

- Em `web/app/admin/page.tsx`, adicionar um botão "Sair" que chama `POST /api/auth/logout` e redireciona para `/login`.

## Critério de conclusão

- `/barbearias` e `/users` na API retornam `401` sem o header `Authorization` válido.
- Login via `/login` grava o cookie HttpOnly e redireciona para `/`.
- Acessar `/` sem cookie válido redireciona para `/login`.
- `/admin` continua acessível sem login (decisão de escopo).
- O painel em `/admin` continua funcionando normalmente após login (as Route Handlers repassam o token).
- Logout limpa o cookie e volta a bloquear `/`.
