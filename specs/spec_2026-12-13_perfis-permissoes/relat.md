# Relatório de validação — Permissões por perfil e tela de administração

Data: 2026-12-13

## O que foi feito vs. planejado

Executado conforme `plan.md`, com um desvio técnico necessário: `prisma migrate dev` recusou rodar de forma não-interativa por causa do aviso de drop de tabela não vazia (`UsuarioPermissao`, 7 linhas). O SQL foi gerado via `prisma migrate diff`, a pasta de migration criada manualmente e aplicada com `prisma migrate deploy`. O schema final é idêntico ao planejado.

- `Perfil`/`PerfilPermissao` criados; `UsuarioPermissao` removida.
- Seed cria perfis `ADMIN`/`BARBEIRO`, catálogo com as 2 novas permissões (`perfis.ler`, `perfis.editar`), e concede todas ao perfil `ADMIN`.
- `JwtAuthGuard` busca permissões via perfil (uma query com `include`), considerando `desactiveAt` do perfil.
- Novo módulo `perfil` (controller/service/guard) com `GET /perfis` e `POST`/`DELETE` de atribuição/revogação.
- Nova página `/admin/permissoes` com matriz de checkboxes; nova aba "Permissões" na navegação (e as demais abas agora também respeitam a permissão de leitura correspondente).

## Build, testes e auditoria

- API: `npm run build` — sucesso. `npm test` — 1 arquivo, 1 teste, passou. `npm audit --omit=dev` — 0 vulnerabilidades.
- Frontend: `npm run build` — sucesso, com as novas rotas (`/admin/permissoes`, `/api/perfis`, `/api/perfis/[id]/permissoes`, `/api/perfis/[id]/permissoes/[permissaoId]`) mapeadas. `npm audit --omit=dev` — 0 vulnerabilidades.

## Verificação funcional

Inspeção direta do banco (leitura) confirmou: perfil `ADMIN` com as 9 permissões do catálogo, perfil `BARBEIRO` sem nenhuma, nenhum perfil com `desactiveAt` preenchido — exatamente como esperado pela regra de seed.

## Pontos de segurança/quebras observados

- Nenhuma quebra remanescente. A janela de risco prevista na Etapa 3 (admin sem permissão entre a migration e o seed) foi minimizada rodando os dois em sequência imediata durante a execução.
- `proxy.ts` continua protegendo só `/` (gap pré-existente, fora do escopo desta demanda).
