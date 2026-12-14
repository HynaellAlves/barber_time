# Relatório — Criar perfis de acesso

## Etapa 5 — Varredura e Validação

- `npm audit --omit=dev` em `api/` e `web/`: 0 vulnerabilidades.
- Build + testes (1/1) da API: ok. Build do web: ok.
- Teste manual (servidores rodando, via `curl`):
  1. Login como admin.
  2. `POST /perfis` com `{ nome: "Gerente Regional", descricao: "..." }` → `role` normalizado corretamente para `GERENTE_REGIONAL`.
  3. `POST /users` com `role: "GERENTE_REGIONAL"` → criado sem exigir/bloquear `barbeariaId` (perfil fora da regra especial ADMIN/BARBEIRO).
  4. `POST /perfis/:id/permissoes` → continua funcionando após a mudança do guard (lógica path-aware diferencia corretamente `criar` de `editar`).
  5. Usuário de teste desativado ao final (não há rota de hard-delete para usuários); perfil de teste `GERENTE_REGIONAL` permanece no banco (não há rota de exclusão de perfil — fora do escopo desta spec).

## Resumo da implementação
- Schema: enum `Role` removido; `Perfil.role`/`User.role` agora `String`.
- `PerfilService.create`: normaliza `nome` → `role` (uppercase, espaços→`_`).
- `POST /perfis` com permissão nova `perfis.criar`; guard distingue rotas por path, não só por método.
- Frontend: select de cargo em "Novo usuário" lista perfis ativos dinamicamente; novo `NovoPerfilModal.tsx` na tela de Perfis.
