# Relatório — Tabela de auditoria

## O que foi feito

### Backend (`api`)
- Nova tabela `AuditoriaLog` (`entidade`, `entidadeId`, `acao`, `userEmail`, `payload` JSON,
  `createdAt`), sem FK para `User` — decisão tomada durante a execução para desacoplar a
  auditoria do ciclo de vida do usuário (sem risco de erro de leitura/join se um usuário deixar
  de existir).
- **Trigger de imutabilidade no banco**: `UPDATE`/`DELETE` em `AuditoriaLog` são bloqueados por um
  trigger Postgres (`trg_auditoria_log_imutavel`), de onde quer que a tentativa venha — só
  `INSERT` e leitura são permitidos. Verificado manualmente: `INSERT` funciona, `UPDATE`/`DELETE`
  retornam erro `P0001` do Postgres.
- Nova permissão `auditoria.ler` no catálogo do seed, concedida automaticamente ao perfil ADMIN.
  **Seed já executado** contra o banco de dev — a permissão está concedida.
- Novo módulo `api/src/auditoria/`: `AuditoriaService` com 4 métodos públicos por entidade
  (`registrarBarbearia`, `registrarPerfil`, `registrarPerfilPermissao`, `registrarUsuario`), cada
  um recebendo `userId` + `acao` (tipo `AcaoAuditoria`, união literal fechada) + o registro
  resultante; internamente resolve o email do autor via `credencial.findUnique` e grava o
  snapshot em `userEmail` (fallback `"desconhecido"` se não houver credencial); nunca lança —
  qualquer falha é logada e a ação de negócio segue intacta. `AuditoriaController` (`GET
  /auditoria`, com filtros opcionais `entidade`/`userEmail`), protegido por
  `AuditoriaPermissaoGuard`.
- 10 pontos de escrita instrumentados em `BarbeariaController`, `PerfilController` e
  `UserController`, cada um chamando o método da sua entidade com a `acao` certa, após o sucesso
  da operação original.
- Testes novos: `auditoria.service.spec.ts` (9 testes, cobrindo os 4 métodos, resolução de email,
  fallback, falhas silenciosas, filtros de `findAll`) e `auditoria-permissao.guard.spec.ts` (3
  testes).

### Frontend (`web`)
- Proxy `GET /api/auditoria` (repassa query string).
- Página `/admin/auditoria` (server component, sem context — mesma decisão já tomada para dados
  sensíveis/log).
- `AuditoriaTabela.tsx`: tabela só-leitura (Data/Hora, Usuário, Entidade, Ação), clique na linha
  abre `DetailModal` com o payload formatado em JSON.
- Novo item no menu/cards (`navItems.ts`), atrás da permissão `auditoria.ler`.

## Decisões tomadas durante a execução (divergências do plano original)
1. **Imutabilidade via trigger no banco**: adicionada após pergunta direta do dono do projeto
   sobre triggers Postgres — trava independente do mecanismo de escrita manual já decidido.
2. **`userEmail` sem FK, em vez de `userId` com relação**: o controller continua passando só
   `userId` (sem mudança nos controllers); é o `AuditoriaService` que resolve e grava o snapshot
   do email, desacoplando a leitura da auditoria do `User`.

## Validação (Etapa 5)
- `api`: `npm run build` ✓, `npm run lint` ✓ (0 erros/warnings), `npx tsc --noEmit` ✓, `npm test`
  → 9 arquivos, 42 testes ✓, `npm audit --omit=dev` → 0 vulnerabilidades.
- `web`: `npm run lint` ✓, `npx next typegen` + `npx tsc --noEmit` ✓, `npm test` → 8 arquivos, 26
  testes ✓, `npm run build` ✓ (rotas `/admin/auditoria` e `/api/auditoria` no mapa), `npm audit
  --omit=dev` → 0 vulnerabilidades.
- Trigger de imutabilidade verificado manualmente contra o banco de dev (script descartável,
  removido após o teste): `INSERT` ok, `UPDATE`/`DELETE` bloqueados.
- Seed executado contra o banco de dev: permissão `auditoria.ler` criada e concedida ao ADMIN.
- `git status`: só os arquivos esperados (módulo novo, migrations novas, controllers/módulos
  existentes modificados para instrumentação, arquivos novos no web, spec).

## Itens aceitos como fora de escopo
- Sem paginação em `GET /auditoria` (mesmo padrão de todos os `findAll` do projeto hoje).
- Sem filtros na UI da tela `/admin/auditoria` (só lista; filtros por `entidade`/`userEmail` já
  existem na API, mas não foram pedidos para a tela).
- Sessão (login/logout) continua fora do escopo da auditoria, por decisão explícita anterior.
