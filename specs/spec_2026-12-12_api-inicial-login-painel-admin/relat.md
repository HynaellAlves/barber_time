# Relatório de Validação Final — Primeiras rotas da API, login com JWT/Argon2 e painel admin simples

Data: 2026-12-12

## 1. Aderência ao plano

Todos os passos do `plan.md` foram implementados:

- Schema `Sessao` criado e migrado no banco do Render (migration `add_sessao` aplicada).
- `argon2` e `@nestjs/jwt` instalados.
- `JWT_SECRET` e `JWT_EXPIRES_IN` em `.env`/`.env.example`.
- Módulos `Barbearia`, `User` e `Auth` implementados com as rotas e regras de validação descritas no plano.
- `User.create` cria `Credencial` e, quando `role = BARBEIRO`, o vínculo `BarbeariaUsuario`, tudo em uma transação.
- `Auth.login` valida a senha com Argon2, emite JWT e persiste `Sessao`.
- Painel simples em `web/app/admin/page.tsx` com formulários e listas de Barbearia e User.

**Desvio explícito autorizado pelo dono do projeto**: o plano previa o painel chamando `NEXT_PUBLIC_API_URL` diretamente do client. Durante a execução, o dono do projeto instruiu usar **Route Handlers** do Next.js como camada intermediária ("lembre que vamos usar router handless"). Implementado em `web/app/api/barbearias/route.ts` e `web/app/api/users/route.ts`, que fazem proxy server-side para a API Nest. O client agora chama apenas `/api/*` local.

**Adição não prevista no plano, mas necessária (achado de bug em teste manual)**: ao criar um usuário BARBEIRO com `barbeariaId` inexistente, a API retornava `500` genérico em vez de um erro de validação. Corrigido em `user.service.ts` com uma verificação explícita de existência da barbearia antes da criação, retornando `400 Bad Request` com mensagem clara. Reportado ao dono do projeto e corrigido com aprovação.

## 2. Build e testes

- `npm run build --workspaces --if-present`: sucesso em `web` e `api`.
- `npm run test --workspaces --if-present`: suíte de testes da `api` (Vitest) passou (1/1).
- `web` não possui suíte de testes própria ainda.

## 3. Segurança, quebras e brechas de sistema

- Senhas nunca retornadas em texto puro em nenhuma resposta da API (confirmado em `findAll`/`create`/`login`).
- CORS habilitado apenas para `WEB_URL` configurado.
- Validação de `barbeariaId` corrigida (ver item 1), eliminando erro 500 não tratado em entrada inválida.
- Nenhuma rota protegida por JWT ainda — consistente com o escopo combinado para esta demanda (proteção fica para demanda futura).
- Segredos reais (`DATABASE_URL`, `JWT_SECRET`) permanecem apenas em `.env`, nunca commitados; `.env.example` só com placeholders.
- Dados de teste criados durante a validação manual (Barbearia Debug, Barbeiro Teste, Barbeiro Teste 2) foram removidos do banco do Render, confirmado por consulta direta.

## 4. Aderência às diretrizes e stacks do projeto

- Revisado `DIRETRIZES.md`: nenhuma dependência ou ferramenta fora das stacks aceitas foi usada.
- `argon2`, `@nestjs/jwt`, `@prisma/adapter-pg` e `pg` foram adicionados à lista de stacks aceitas em `DIRETRIZES.md`, com autorização explícita do dono do projeto antes da edição.

## 5. Vulnerabilidades de dependências

- `npm audit` (root, cobrindo `web` e `api`): **0 vulnerabilidades**.

## Conclusão

Demanda concluída conforme o plano, com os dois desvios acima explicitamente autorizados/reportados ao dono do projeto. Nenhum commit/push foi realizado ainda — pendente de autorização explícita, conforme `DIRETRIZES.md`.
