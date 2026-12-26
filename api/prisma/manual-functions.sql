-- Funções Postgres mantidas manualmente, FORA do contrato/migrações do
-- Prisma (contract.prisma não tem como declarar funções SQL arbitrárias).
--
-- Fonte da verdade é o banco de produção; este arquivo é só documentação
-- + histórico, pra não perder a definição de novo (já aconteceu uma vez,
-- na migração Prisma 7 -> 8 — ver DEBITOS.md). Qualquer alteração aqui
-- precisa ser aplicada manualmente no banco (CREATE OR REPLACE FUNCTION
-- é idempotente, seguro de rodar de novo) e este arquivo atualizado junto.

-- Usada pelas policies de RLS de SELECT/UPDATE/DELETE (ex.: service_select_own,
-- barbershop_update) pra checar se a permissão setada em app.permissions
-- (via current_setting, setada pelo backend por request) contém a permissão
-- pedida.
CREATE OR REPLACE FUNCTION public.app_has_permission(permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  SELECT COALESCE(
    (',' || current_setting('app.permissions', true) || ',') LIKE ('%,' || permission || ',%'),
    false
  );
$function$;

-- Usada pela policy de INSERT em AuditLog (audit_log_insert) pra decidir
-- se o usuário tem permissão de gravar um registro de auditoria para um
-- dado par (entity, action). Toda vez que um novo AuditService.recordX()
-- é chamado com uma action que não está mapeada aqui, o INSERT falha
-- silenciosamente (capturado por try/catch em audit.service.ts, só loga
-- erro) — ou seja, ADICIONAR UM NOVO MAPEAMENTO AQUI É OBRIGATÓRIO toda
-- vez que uma nova entidade/action passa a ser auditada.
CREATE OR REPLACE FUNCTION public.app_permissions_for_audit(entity text, action text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE entity || ':' || action
    WHEN 'Barbershop:CREATE' THEN ARRAY['barbershops.create']
    WHEN 'Barbershop:EDIT' THEN ARRAY['barbershops.edit']
    WHEN 'Barbershop:DELETE' THEN ARRAY['barbershops.delete']
    WHEN 'Profile:CREATE' THEN ARRAY['profiles.create']
    WHEN 'ProfilePermission:ASSIGN_PERMISSION' THEN ARRAY['profiles.edit']
    WHEN 'ProfilePermission:REVOKE_PERMISSION' THEN ARRAY['profiles.edit']
    WHEN 'User:CREATE' THEN ARRAY['users.create']
    WHEN 'User:EDIT' THEN ARRAY['users.edit']
    WHEN 'User:DEACTIVATE' THEN ARRAY['users.deactivate']
    WHEN 'User:REACTIVATE' THEN ARRAY['users.deactivate']
    WHEN 'Service:CREATE' THEN ARRAY['services.createall', 'services.createown']
    WHEN 'Service:EDIT' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:DEACTIVATE' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:REACTIVATE' THEN ARRAY['services.editall', 'services.editown']
    WHEN 'Service:DELETE' THEN ARRAY['services.deleteall', 'services.deleteown']
    WHEN 'Appointment:DELETE' THEN ARRAY['appointments.deleteall', 'appointments.deleteown']
    WHEN 'Appointment:EDIT' THEN ARRAY['appointments.editall', 'appointments.editown']
    WHEN 'WorkSchedule:EDIT' THEN ARRAY['schedules.editall', 'schedules.editown']
    ELSE ARRAY[]::text[]
  END;
$function$;
