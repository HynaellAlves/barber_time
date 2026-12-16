# Dívidas Técnicas

Última atualização: 2026-12-16

Registro de dívidas técnicas identificadas durante a implementação de features, correções ou testes — coisas que foram conscientemente deixadas de lado (por escopo, tempo ou decisão explícita) e precisam ser resolvidas em algum momento futuro. Não é uma lista de bugs em produção; é o que sabemos que falta ou está frágil, mas aceitamos por ora.

Cada item deve conter: identificador sequencial (DT-N, nunca reutilizado), data em que foi identificado, título curto, origem (o que estava sendo feito quando foi descoberto) e descrição técnica do que falta/está frágil e por quê. Um item fechado também traz data de fechamento e resolução.

## Dívidas Abertas

### DT-2. `GET /auditoria` sem paginação
- **Data**: 2026-12-15
- **Origem**: feature de auditoria (`specs/spec_2026-12-15_auditoria`)
- **Descrição**: o endpoint retorna todos os registros que casam com os filtros (`entidade`/`userEmail`), sem `skip`/`take`. Conforme o volume de ações cresce, a listagem completa fica cara tanto pra API quanto pro carregamento da tela `/admin/auditoria`.

### DT-3. Tela `/admin/auditoria` sem filtros de UI
- **Data**: 2026-12-15
- **Origem**: feature de auditoria (`specs/spec_2026-12-15_auditoria`)
- **Descrição**: a API já aceita `entidade` e `userEmail` como query params, mas a tela não expõe nenhum campo de filtro — só lista tudo. Usuário precisa rolar manualmente pra achar o que procura.

### DT-6. Cache de contexto sem sincronização entre usuários diferentes
- **Data**: 2026-12-16
- **Origem**: fechamento parcial do DT-4 (invalidação cross-tab via `localStorage`)
- **Descrição**: a invalidação cross-tab resolve abas do mesmo navegador/usuário, mas dois usuários diferentes (ex.: dois admins em máquinas distintas) continuam sem sincronização — cada um só vê a atualização quando o próprio TTL de 5 minutos expirar. Resolver isso exigiria infraestrutura de tempo real (WebSocket/SSE) com o backend empurrando eventos de invalidação, escopo bem maior que um ajuste de cache.

### DT-5. Senha da role `barber_time_app` sem rotação automática
- **Data**: 2026-12-15
- **Origem**: feature de RLS nas tabelas de negócio (`specs/spec_2026-12-15_rls`)
- **Descrição**: a senha da role usada pela API em runtime foi gerada manualmente uma vez e vive em `DATABASE_URL_APP` (env var local e no Render). Não há processo de rotação periódica nem de revogação rápida em caso de vazamento — hoje seria uma troca manual (gerar senha nova, `ALTER ROLE`, atualizar a env var, redeploy).

## Dívidas Fechadas

### DT-4. Cache de contexto (`BarbeariasContext`/`MeContext`) sem invalidação entre abas/usuários
- **Data**: 2026-12-15
- **Origem**: fix do bug de lista desatualizada após criar barbearia (`invalidar()` no `BarbeariasContext`)
- **Descrição**: `invalidar()` força refetch só na aba/sessão React que chamou a ação. Se dois usuários (ou duas abas do mesmo usuário) estiverem com a tela de barbearias aberta, só quem executou a escrita vê a atualização imediata — as outras abas continuam servindo do cache até o TTL de 5 minutos expirar.
- **Data de fechamento**: 2026-12-16
- **Resolução**: `criarContextoComCache` passou a propagar `invalidar()` via `localStorage` (chave única e compartilhada por todos os contexts, sem distinção de tipo; valor gravado é um timestamp, para garantir que cada chamada mude o valor) e o evento `storage`, que dispara nas demais abas do mesmo navegador/origem. Fecha o caso de múltiplas abas do mesmo usuário; o caso de usuários diferentes continua em aberto, registrado como DT-6.

### DT-1. `BarbeariaUsuario` sem policy de DELETE no RLS
- **Data**: 2026-12-15
- **Origem**: feature de RLS nas tabelas de negócio (`specs/spec_2026-12-15_rls`)
- **Descrição**: a tabela `BarbeariaUsuario` teve RLS habilitado com policies de SELECT/INSERT/UPDATE, mas nenhuma de DELETE, porque nenhum código ainda removia um vínculo de usuário com barbearia. Se um fluxo futuro passasse a excluir vínculos, o DELETE afetaria 0 linhas silenciosamente (RLS nega por padrão sem policy) até que a policy fosse adicionada.
- **Data de fechamento**: 2026-12-16
- **Resolução**: adicionada a policy `barbearia_usuario_delete` (migration `20261216004957_barbearia_usuario_delete_policy`), exigindo `usuarios.editar`, como parte da feature de troca de cargo de usuário (`specs/spec_2026-12-15_editar-cargo-usuario`), que passou a fazer hard-delete do vínculo quando o cargo muda para fora de BARBEIRO. Verificado contra o Postgres de dev: DELETE funciona quando o chamador tem `usuarios.editar` junto com `usuarios.ler` (RLS exige que a linha também passe pela policy de SELECT).
