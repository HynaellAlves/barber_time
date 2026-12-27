import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import * as argon2 from 'argon2';
import contractJson from '../prisma/contract.json' with { type: 'json' };
import { assignHomePermission } from './permission/assign-home-permission.js';
import type { Contract } from './prisma/types.js';

try {
  process.loadEnvFile('.env');
} catch {
  // .env é opcional (ex: variáveis já definidas pelo ambiente de deploy)
}

const PERMISSION_CATALOG = [
  { key: 'users.create', description: 'Criar usuários.' },
  { key: 'users.read', description: 'Listar usuários.' },
  { key: 'users.edit', description: 'Editar usuários.' },
  { key: 'users.deactivate', description: 'Desativar usuários.' },
  { key: 'barbershops.create', description: 'Criar barbearias.' },
  { key: 'barbershops.read', description: 'Listar barbearias.' },
  { key: 'barbershops.edit', description: 'Editar barbearias.' },
  { key: 'barbershops.delete', description: 'Excluir barbearias.' },
  { key: 'profiles.read', description: 'Listar profiles e suas permissões.' },
  { key: 'profiles.edit', description: 'Atribuir/revogar permissões de um profile.' },
  { key: 'audit.read', description: 'Consultar o histórico de auditoria.' },
  { key: 'schedule.read', description: 'Ver a agenda e os agendamentos do barbeiro.' },
  { key: 'home.admin', description: 'Direciona o login para o painel administrativo.' },
  { key: 'home.barber', description: 'Direciona o login para a agenda do barbeiro.' },
  { key: 'appointments.read', description: 'Ver os agendamentos de todas as barbearias.' },
  { key: 'services.readall', description: 'Ver os serviços de todas as barbearias.' },
  { key: 'services.readown', description: 'Ver os próprios serviços.' },
  { key: 'services.createall', description: 'Criar serviços em qualquer barbearia.' },
  { key: 'services.createown', description: 'Criar os próprios serviços.' },
  { key: 'services.editall', description: 'Editar/desativar/reativar serviços de qualquer barbearia.' },
  { key: 'services.editown', description: 'Editar/desativar/reativar os próprios serviços.' },
  { key: 'services.deleteall', description: 'Excluir permanentemente serviços de qualquer barbearia.' },
  { key: 'services.deleteown', description: 'Excluir permanentemente os próprios serviços.' },
  { key: 'appointments.deleteall', description: 'Excluir permanentemente agendamentos de qualquer barbearia.' },
  { key: 'appointments.deleteown', description: 'Excluir permanentemente os próprios agendamentos.' },
  { key: 'appointments.editall', description: 'Editar (reagendar/corrigir dados) agendamentos de qualquer barbearia.' },
  { key: 'appointments.editown', description: 'Editar (reagendar/corrigir dados) os próprios agendamentos.' },
  { key: 'schedules.readall', description: 'Ver o horário de trabalho de qualquer barbeiro.' },
  { key: 'schedules.readown', description: 'Ver o próprio horário de trabalho.' },
  { key: 'schedules.editall', description: 'Editar o horário de trabalho de qualquer barbeiro.' },
  { key: 'schedules.editown', description: 'Editar o próprio horário de trabalho.' },
];

const PROFILE_CATALOG = [
  {
    code: 'ADMIN' as const,
    name: 'Administrador',
    description: 'Gerencia barbearias, usuários, serviços e permissões do sistema.',
  },
  {
    code: 'BARBER' as const,
    name: 'Barbeiro',
    description: 'Atende clientes e gerencia sua própria agenda e serviços.',
  },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD são obrigatórios.');
  }

  const db = postgres({
    contract: contractFromJson<Contract>(contractJson),
    url: process.env.DATABASE_URL,
  });

  await db.transaction(async (tx) => {
    for (const permission of PERMISSION_CATALOG) {
      await tx.orm.public.Permission.upsert({
        create: permission,
        update: { description: permission.description },
        conflictOn: ['key'],
      });
    }

    for (const profile of PROFILE_CATALOG) {
      await tx.orm.public.Profile.upsert({
        create: profile,
        update: { name: profile.name, description: profile.description },
        conflictOn: ['code'],
      });
    }

    const user = await tx.orm.public.User.where((u) =>
      u.credential.some((c) => c.email.eq(email)),
    ).first();

    if (!user) {
      const passwordHash = await argon2.hash(password);
      const newUser = await tx.orm.public.User.create({
        name: 'Admin',
        role: 'ADMIN',
        credential: (credential) => credential.create({ email, password: passwordHash }),
      });
      console.log(`Admin inicial criado: ${newUser.id} (${email})`);
    } else {
      console.log(`Já existe um usuário com o email ${email}.`);
    }

    const adminProfile = await tx.orm.public.Profile.where({ code: 'ADMIN' }).firstOrThrow();
    const permissions = await tx.orm.public.Permission.all();
    for (const permission of permissions) {
      if (permission.key.startsWith('home.')) continue;

      await tx.orm.public.ProfilePermission.upsert({
        create: { profileId: adminProfile.id, permissionId: permission.id },
        update: {},
        conflictOn: ['profileId', 'permissionId'],
      });
    }

    console.log('Permissões do catálogo garantidas para o profile ADMIN.');

    const profiles = await tx.orm.public.Profile.all();

    for (const profile of profiles) {
      await assignHomePermission(tx, profile.id, profile.code);
    }

    const barberProfile = profiles.find((p) => p.code === 'BARBER');
    if (barberProfile) {
      const schedulePermission = await tx.orm.public.Permission.where({ key: 'schedule.read' }).firstOrThrow();
      await tx.orm.public.ProfilePermission.upsert({
        create: { profileId: barberProfile.id, permissionId: schedulePermission.id },
        update: {},
        conflictOn: ['profileId', 'permissionId'],
      });

      const barberOwnKeys = [
        'services.readown',
        'services.createown',
        'services.editown',
        'services.deleteown',
        'appointments.deleteown',
        'appointments.editown',
        'schedules.readown',
        'schedules.editown',
      ];
      for (const key of barberOwnKeys) {
        const permission = await tx.orm.public.Permission.where({ key }).firstOrThrow();
        await tx.orm.public.ProfilePermission.upsert({
          create: { profileId: barberProfile.id, permissionId: permission.id },
          update: {},
          conflictOn: ['profileId', 'permissionId'],
        });
      }
    }

    console.log('Permissões de home/agenda garantidas para ADMIN e BARBER.');
  });

  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
