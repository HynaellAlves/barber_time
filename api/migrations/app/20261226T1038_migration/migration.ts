#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8d5b51e1c86f015cc44af2943a42d02ecbfc782f36f19dfbe9a01fba598a76aa/contract';
import endContract from '../../snapshots/8d5b51e1c86f015cc44af2943a42d02ecbfc782f36f19dfbe9a01fba598a76aa/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a8337b0811fa273590301a8391eac8346f3d70c52053a566df86f0318dafa84b/contract';
import startContract from '../../snapshots/a8337b0811fa273590301a8391eac8346f3d70c52053a566df86f0318dafa84b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, rawSql, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_delete_all' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`app_has_permission('appointments.deleteall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_delete_own' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`(app_has_permission('appointments.deleteown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      rawSql({
        id: 'recreate.app_has_permission',
        label: 'Recria app_has_permission (rastreada pela primeira vez)',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [],
        execute: [
          {
            description: 'recria app_has_permission',
            sql: `CREATE OR REPLACE FUNCTION public.app_has_permission(permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
AS $function$
  SELECT COALESCE(
    (',' || current_setting('app.permissions', true) || ',') LIKE ('%,' || permission || ',%'),
    false
  );
$function$`,
          },
        ],
        postcheck: [],
      }),
      rawSql({
        id: 'recreate.app_permissions_for_audit.appointment_delete',
        label: 'Adiciona Appointment:DELETE em app_permissions_for_audit',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [],
        execute: [
          {
            description: 'recria app_permissions_for_audit com o caso Appointment:DELETE',
            sql: `CREATE OR REPLACE FUNCTION public.app_permissions_for_audit(entity text, action text)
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
    WHEN 'WorkSchedule:EDIT' THEN ARRAY['schedules.editall', 'schedules.editown']
    ELSE ARRAY[]::text[]
  END;
$function$`,
          },
        ],
        postcheck: [
          {
            description: 'Appointment:DELETE mapeado',
            sql: `SELECT app_permissions_for_audit('Appointment', 'DELETE') = ARRAY['appointments.deleteall', 'appointments.deleteown'] AS "result"`,
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
