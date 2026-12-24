#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/61e3c1c36169f2b4fb7cd764028f370bae81e1c2b47f594b7cc9805afad532dc/contract';
import endContract from '../../snapshots/61e3c1c36169f2b4fb7cd764028f370bae81e1c2b47f594b7cc9805afad532dc/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'Weekday',
        members: ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'],
      }),
      this.createTable({
        schema: 'public',
        table: 'Appointment',
        columns: [
          col('barberId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('barbershopId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('clientEmail', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('clientName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('clientPhone', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('endAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('lookupCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'Appointment_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'AppointmentService',
        columns: [
          col('appointmentId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('price', 'numeric(10,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 10, scale: 2 },
            },
          }),
          col('serviceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'AppointmentService_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'AuditLog',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('entity', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('entityId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('payload', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('userEmail', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'AuditLog_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Barbershop',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'Barbershop_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'BarbershopUser',
        columns: [
          col('barbershopId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'BarbershopUser_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Credential',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('password', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'Credential_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Permission',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'Permission_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Profile',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deactivatedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'Profile_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'ProfilePermission',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('permissionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('profileId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'ProfilePermission_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Service',
        columns: [
          col('barbershopId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deactivatedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('durationMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('price', 'numeric(10,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 10, scale: 2 },
            },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'Service_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'Session',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deletedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('token', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'Session_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('deactivatedAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'User_pkey' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'WorkSchedule',
        columns: [
          col('barbershopId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('closed', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('endTime', 'time', { notNull: true, codecRef: { codecId: 'pg/time-string@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slotIntervalMinutes', 'int4', {
            notNull: true,
            default: lit(30),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('startTime', 'time', { notNull: true, codecRef: { codecId: 'pg/time-string@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('weekday', '"Weekday"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'Weekday' } },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'WorkSchedule_pkey' })],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Appointment',
        index: 'Appointment_lookupCode_key',
        columns: ['lookupCode'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'AppointmentService',
        index: 'AppointmentService_appointmentId_serviceId_key',
        columns: ['appointmentId', 'serviceId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_createdAt_idx',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_entity_entityId_idx',
        columns: ['entity', 'entityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_userEmail_idx',
        columns: ['userEmail'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BarbershopUser',
        index: 'BarbershopUser_barbershopId_userId_key',
        columns: ['barbershopId', 'userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Credential',
        index: 'Credential_email_key',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Credential',
        index: 'Credential_userId_key',
        columns: ['userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Permission',
        index: 'Permission_key_key',
        columns: ['key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Profile',
        index: 'Profile_role_key',
        columns: ['role'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'ProfilePermission',
        index: 'ProfilePermission_profileId_permissionId_key',
        columns: ['profileId', 'permissionId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Session',
        index: 'Session_token_key',
        columns: ['token'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkSchedule',
        index: 'WorkSchedule_userId_weekday_key',
        columns: ['userId', 'weekday'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Appointment',
        foreignKey: {
          name: 'Appointment_barberId_fkey',
          columns: ['barberId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Appointment',
        foreignKey: {
          name: 'Appointment_barbershopId_fkey',
          columns: ['barbershopId'],
          references: { schema: 'public', table: 'Barbershop', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AppointmentService',
        foreignKey: {
          name: 'AppointmentService_appointmentId_fkey',
          columns: ['appointmentId'],
          references: { schema: 'public', table: 'Appointment', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AppointmentService',
        foreignKey: {
          name: 'AppointmentService_serviceId_fkey',
          columns: ['serviceId'],
          references: { schema: 'public', table: 'Service', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BarbershopUser',
        foreignKey: {
          name: 'BarbershopUser_barbershopId_fkey',
          columns: ['barbershopId'],
          references: { schema: 'public', table: 'Barbershop', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BarbershopUser',
        foreignKey: {
          name: 'BarbershopUser_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Credential',
        foreignKey: {
          name: 'Credential_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ProfilePermission',
        foreignKey: {
          name: 'ProfilePermission_permissionId_fkey',
          columns: ['permissionId'],
          references: { schema: 'public', table: 'Permission', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ProfilePermission',
        foreignKey: {
          name: 'ProfilePermission_profileId_fkey',
          columns: ['profileId'],
          references: { schema: 'public', table: 'Profile', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Service',
        foreignKey: {
          name: 'Service_barbershopId_fkey',
          columns: ['barbershopId'],
          references: { schema: 'public', table: 'Barbershop', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Session',
        foreignKey: {
          name: 'Session_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkSchedule',
        foreignKey: {
          name: 'WorkSchedule_barbershopId_fkey',
          columns: ['barbershopId'],
          references: { schema: 'public', table: 'Barbershop', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkSchedule',
        foreignKey: {
          name: 'WorkSchedule_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'Appointment' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'AppointmentService' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'AuditLog' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'Barbershop' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'BarbershopUser' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'Service' }),
      this.enableRowLevelSecurity({ schema: 'public', table: 'WorkSchedule' }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_insert' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`true`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_select_all' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`app_has_permission('appointments.read'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_select_by_code' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`("lookupCode" = current_setting('app.lookup_code'::text, true))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_select_own' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(app_has_permission('schedule.read'::text) AND ("barberId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Appointment',
        policy: {
          naming: { kind: 'exact', name: 'appointment_select_public_booking' },
          tableName: 'Appointment',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(current_setting('app.public_booking'::text, true) = 'true'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'AppointmentService',
        policy: {
          naming: { kind: 'exact', name: 'appointment_service_insert' },
          tableName: 'AppointmentService',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`
        (EXISTS ( SELECT 1
           FROM "Appointment" a
          WHERE ((a.id = "AppointmentService"."appointmentId") AND (a."lookupCode" = current_setting('app.lookup_code'::text, true)))))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'AppointmentService',
        policy: {
          naming: { kind: 'exact', name: 'appointment_service_select_by_code' },
          tableName: 'AppointmentService',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`
        (EXISTS ( SELECT 1
           FROM "Appointment" a
          WHERE ((a.id = "AppointmentService"."appointmentId") AND (a."lookupCode" = current_setting('app.lookup_code'::text, true)))))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'AuditLog',
        policy: {
          naming: { kind: 'exact', name: 'audit_log_insert' },
          tableName: 'AuditLog',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`
        (EXISTS ( SELECT 1
           FROM unnest(app_permissions_for_audit("AuditLog".entity, "AuditLog".action)) perm(perm)
          WHERE app_has_permission(perm.perm)))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'AuditLog',
        policy: {
          naming: { kind: 'exact', name: 'audit_log_select' },
          tableName: 'AuditLog',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`app_has_permission('audit.read'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Barbershop',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_delete' },
          tableName: 'Barbershop',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`app_has_permission('barbershops.delete'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Barbershop',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_insert' },
          tableName: 'Barbershop',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`app_has_permission('barbershops.create'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Barbershop',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_select' },
          tableName: 'Barbershop',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(app_has_permission('barbershops.read'::text) OR app_has_permission('users.create'::text) OR app_has_permission('users.edit'::text))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Barbershop',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_select_public' },
          tableName: 'Barbershop',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`true`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Barbershop',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_update' },
          tableName: 'Barbershop',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`app_has_permission('barbershops.edit'::text)`,
          withCheck: sql`app_has_permission('barbershops.edit'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_delete' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'delete',
          roles: ['public'],
          using: sql`app_has_permission('users.edit'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_insert' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`app_has_permission('users.create'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_select' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(app_has_permission('users.read'::text) OR app_has_permission('barbershops.read'::text))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_select_own' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`("userId" = current_setting('app.user_id'::text, true))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_select_public' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`true`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'BarbershopUser',
        policy: {
          naming: { kind: 'exact', name: 'barbershop_user_update' },
          tableName: 'BarbershopUser',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`app_has_permission('users.edit'::text)`,
          withCheck: sql`app_has_permission('users.edit'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_insert_all' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`app_has_permission('services.createall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_insert_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`
        (app_has_permission('services.createown'::text) AND (EXISTS ( SELECT 1
           FROM "BarbershopUser" bu
          WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_select_all' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`app_has_permission('services.readall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_select_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`
        (app_has_permission('services.readown'::text) AND (EXISTS ( SELECT 1
           FROM "BarbershopUser" bu
          WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_select_public' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`("deactivatedAt" IS NULL)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_update_all' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`app_has_permission('services.editall'::text)`,
          withCheck: sql`app_has_permission('services.editall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'Service',
        policy: {
          naming: { kind: 'exact', name: 'service_update_own' },
          tableName: 'Service',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`
        (app_has_permission('services.editown'::text) AND (EXISTS ( SELECT 1
           FROM "BarbershopUser" bu
          WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
      `,
          withCheck: sql`
        (app_has_permission('services.editown'::text) AND (EXISTS ( SELECT 1
           FROM "BarbershopUser" bu
          WHERE ((bu."barbershopId" = "Service"."barbershopId") AND (bu."userId" = current_setting('app.user_id'::text, true))))))
      `,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_insert' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'insert',
          roles: ['public'],
          withCheck: sql`(app_has_permission('schedules.editall'::text) OR app_has_permission('users.create'::text) OR app_has_permission('users.edit'::text))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_select_all' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`app_has_permission('schedules.readall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_select_own' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`(app_has_permission('schedules.readown'::text) AND ("userId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_select_public' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'select',
          roles: ['public'],
          using: sql`true`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_update_all' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`app_has_permission('schedules.editall'::text)`,
          withCheck: sql`app_has_permission('schedules.editall'::text)`,
          permissive: true,
        },
      }),
      this.createRlsPolicy({
        schema: 'public',
        table: 'WorkSchedule',
        policy: {
          naming: { kind: 'exact', name: 'work_schedule_update_own' },
          tableName: 'WorkSchedule',
          namespaceId: 'public',
          operation: 'update',
          roles: ['public'],
          using: sql`(app_has_permission('schedules.editown'::text) AND ("userId" = current_setting('app.user_id'::text, true)))`,
          withCheck: sql`(app_has_permission('schedules.editown'::text) AND ("userId" = current_setting('app.user_id'::text, true)))`,
          permissive: true,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
