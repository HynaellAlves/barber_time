# Relatório de validação — Remover criação de profiles pela aplicação

## Conformidade com o plano

Todos os itens do `plan.md` foram executados exatamente como definido:

- `api/src/profile/profile.controller.ts` — endpoint `POST /profiles` removido.
- `api/src/profile/profile.service.ts` — método `create` removido.
- `api/src/seed.ts` — permissão `profiles.create` removida do `PERMISSION_CATALOG`.
- `web/app/(shell)/admin/profiles/NewProfileModal.tsx` — arquivo apagado.
- `web/app/(shell)/admin/profiles/page.tsx` — uso do modal removido, header ajustado.
- `web/app/lib/permissionLabels.ts` — entrada `profiles.create` removida.
- `api/src/profile/profile.service.spec.ts` — apagado (só testava o `create` removido).
- `api/src/profile/profile-permission.guard.spec.ts` e `api/src/audit/audit.service.spec.ts` — confirmados intactos, como previsto (testam mecanismos genéricos que continuam existindo).
- `DEBITOS.md` — entrada de checagem literal de `role` atualizada, incluindo `public-booking.service.ts` e registrando a mitigação.

## Ajuste feito durante a validação, por pedido explícito do dono do projeto

Durante a varredura, foi observado que a opção "Criar profiles de acesso." continuava aparecendo na tela de perfis mesmo depois da remoção do endpoint — porque o `seed.ts` só faz `upsert` (nunca `delete`), então a linha `Permission` e o vínculo `ProfilePermission` já existentes no banco de produção não eram apagados automaticamente, só deixavam de ser reafirmados. Isso já estava documentado no `plan.md` como fora do escopo original, mas o dono do projeto pediu para apagar diretamente do banco agora. Foi executado:

- Um script único (`api/scratch-cleanup-profiles-create.ts`), seguindo o mesmo padrão de conexão do `seed.ts`, que removeu o vínculo `ProfilePermission` (1 registro) e em seguida a `Permission` `profiles.create` do banco.
- O script foi apagado logo após a execução — não é parte do código do projeto, só uma ação pontual de limpeza de dado (mesmo padrão já usado antes no projeto para as funções Postgres manuais).

Nenhuma migration foi necessária, já que não houve mudança de schema — só remoção de dado.

## Testes e segurança

- `api/`: `npx tsc --noEmit` limpo; `npx vitest run` — **159/159 testes passando** (25 arquivos).
- `web/`: `npx tsc --noEmit` limpo; `npx vitest run` — **124/124 testes passando** (24 arquivos).
- Varredura por referências residuais ao código removido (`profiles.create`, `NewProfileModal`, `ProfileService.create`) não encontrou nenhuma pendência fora do que já era esperado manter (guard e teste de auditoria genéricos).
- `npm audit` em `api/` não reporta nenhuma vulnerabilidade nova — só a de `tar` já documentada em `DEBITOS.md`, pré-existente e não relacionada a esta mudança.
- Nenhum desvio das stacks aceitas em `DIRETRIZES.md`.

## Conclusão

Demanda concluída com sucesso, dentro do escopo definido na spec, com um ajuste pontual autorizado explicitamente pelo dono do projeto (limpeza manual do dado órfão no banco). Nenhum achado pendente.
