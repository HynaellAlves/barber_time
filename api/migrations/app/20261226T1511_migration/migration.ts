#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3615f33e631fe604917d44b82ae54d1299167f5a0306fe2ed2fbafbca47d8aff/contract';
import startContract from '../../snapshots/3615f33e631fe604917d44b82ae54d1299167f5a0306fe2ed2fbafbca47d8aff/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/af7b29f412bfaa564df86d7dd1d0f669606b8a3231dd0f52f1a93dcaffc2235e/contract';
import endContract from '../../snapshots/af7b29f412bfaa564df86d7dd1d0f669606b8a3231dd0f52f1a93dcaffc2235e/contract.json' with { type: 'json' };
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
          naming: { kind: 'exact', name: 'appointment_update_all' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`app_has_permission('appointments.editall'::text)`,
          withCheck: sql`app_has_permission('appointments.editall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_update_own' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`(app_has_permission('appointments.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          withCheck: sql`(app_has_permission('appointments.editown'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      rawSql({
        id: 'recreate.app_permissions_for_audit.appointment_edit',
        label: 'Adiciona Appointment:EDIT em app_permissions_for_audit',
        operationClass: 'additive',
        target: { id: 'postgres' },
        precheck: [],
        execute: [
          {
            description: 'recria app_permissions_for_audit com o caso Appointment:EDIT',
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
    WHEN 'Appointment:EDIT' THEN ARRAY['appointments.editall', 'appointments.editown']
    WHEN 'WorkSchedule:EDIT' THEN ARRAY['schedules.editall', 'schedules.editown']
    ELSE ARRAY[]::text[]
  END;
$function$`,
          },
        ],
        postcheck: [
          {
            description: 'Appointment:EDIT mapeado',
            sql: `SELECT app_permissions_for_audit('Appointment', 'EDIT') = ARRAY['appointments.editall', 'appointments.editown'] AS "result"`,
          },
        ],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
