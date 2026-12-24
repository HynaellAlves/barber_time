-- Corrige lacuna: a auditoria de Service (desde a spec de catálogo de
-- servicos) e agora WorkSchedule falhava silenciosamente ao gravar no
-- AuditLog, porque app_permission_for_audit so conhecia uma permissao por
-- entidade:acao e nao foi atualizada para essas entidades, que usam o
-- esquema *all/*own (duas permissoes possiveis por acao). Generaliza pra
-- aceitar qualquer uma de uma lista de permissoes por entidade:acao.

DROP POLICY audit_log_insert ON "AuditLog";
DROP FUNCTION app_permission_for_audit(text, text);

CREATE FUNCTION app_permissions_for_audit(entity text, action text) RETURNS text[] AS $$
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
    WHEN 'WorkSchedule:EDIT' THEN ARRAY['schedules.editall', 'schedules.editown']
    ELSE ARRAY[]::text[]
  END;
$$ LANGUAGE sql IMMUTABLE;

CREATE POLICY audit_log_insert ON "AuditLog" FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM unnest(app_permissions_for_audit(entity, action)) AS perm
      WHERE app_has_permission(perm)
    )
  );
