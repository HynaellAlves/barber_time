import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient } from './generated/prisma/client.js';
import { assignHomePermission } from './permission/assign-home-permission.js';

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
  { key: 'profiles.create', description: 'Criar profiles de acesso.' },
  { key: 'profiles.edit', description: 'Atribuir/revogar permissões de um profile.' },
  { key: 'audit.read', description: 'Consultar o histórico de auditoria.' },
  { key: 'schedule.read', description: 'Ver a agenda e os agendamentos do barbeiro.' },
  { key: 'home.admin', description: 'Direciona o login para o painel administrativo.' },
  { key: 'home.barber', description: 'Direciona o login para a agenda do barbeiro.' },
  { key: 'appointments.read', description: 'Ver os agendamentos de todas as barbearias.' },
  { key: 'services.readall', description: 'Ver os serviços de todas as barbearias.' },
  { key: 'services.readown', description: 'Ver os serviços das próprias barbearias.' },
  { key: 'services.createall', description: 'Criar serviços em qualquer barbearia.' },
  { key: 'services.createown', description: 'Criar serviços nas próprias barbearias.' },
  { key: 'services.editall', description: 'Editar/desativar/reativar serviços de qualquer barbearia.' },
  { key: 'services.editown', description: 'Editar/desativar/reativar serviços das próprias barbearias.' },
  { key: 'schedules.readall', description: 'Ver o horário de trabalho de qualquer barbeiro.' },
  { key: 'schedules.readown', description: 'Ver o próprio horário de trabalho.' },
  { key: 'schedules.editall', description: 'Editar o horário de trabalho de qualquer barbeiro.' },
  { key: 'schedules.editown', description: 'Editar o próprio horário de trabalho.' },
];

const PROFILE_CATALOG = [
  { role: 'ADMIN' as const, description: 'Administrador do sistema.' },
  { role: 'BARBER' as const, description: 'Barbeiro.' },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD são obrigatórios.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  for (const permission of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: { description: permission.description },
      create: permission,
    });
  }

  for (const profile of PROFILE_CATALOG) {
    await prisma.profile.upsert({
      where: { role: profile.role },
      update: { description: profile.description },
      create: profile,
    });
  }

  const user = await prisma.user.findFirst({
    where: { credential: { email } },
  });

  if (!user) {
    const passwordHash = await argon2.hash(password);
    const newUser = await prisma.user.create({
      data: {
        name: 'Admin',
        role: 'ADMIN',
        credential: { create: { email, password: passwordHash } },
      },
    });
    console.log(`Admin inicial criado: ${newUser.id} (${email})`);
  } else {
    console.log(`Já existe um usuário com o email ${email}.`);
  }

  const adminProfile = await prisma.profile.findUniqueOrThrow({ where: { role: 'ADMIN' } });
  const permissions = await prisma.permission.findMany();
  for (const permission of permissions) {
    if (permission.key.startsWith('home.')) continue;

    await prisma.profilePermission.upsert({
      where: { profileId_permissionId: { profileId: adminProfile.id, permissionId: permission.id } },
      update: {},
      create: { profileId: adminProfile.id, permissionId: permission.id },
    });
  }

  console.log('Permissões do catálogo garantidas para o profile ADMIN.');

  const profiles = await prisma.profile.findMany();

  for (const profile of profiles) {
    await assignHomePermission(prisma, profile.id, profile.role);
  }

  const barberProfile = profiles.find((p) => p.role === 'BARBER');
  if (barberProfile) {
    const schedulePermission = await prisma.permission.findUniqueOrThrow({ where: { key: 'schedule.read' } });
    await prisma.profilePermission.upsert({
      where: { profileId_permissionId: { profileId: barberProfile.id, permissionId: schedulePermission.id } },
      update: {},
      create: { profileId: barberProfile.id, permissionId: schedulePermission.id },
    });

    const barberOwnKeys = [
      'services.readown',
      'services.createown',
      'services.editown',
      'schedules.readown',
      'schedules.editown',
    ];
    for (const key of barberOwnKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.profilePermission.upsert({
        where: { profileId_permissionId: { profileId: barberProfile.id, permissionId: permission.id } },
        update: {},
        create: { profileId: barberProfile.id, permissionId: permission.id },
      });
    }
  }

  console.log('Permissões de home/agenda garantidas para ADMIN e BARBER.');
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
