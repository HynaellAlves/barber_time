import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient } from './generated/prisma/client.js';

try {
  process.loadEnvFile('.env');
} catch {
  // .env é opcional (ex: variáveis já definidas pelo ambiente de deploy)
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const senha = process.env.SEED_ADMIN_SENHA;

  if (!email || !senha) {
    throw new Error('SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA são obrigatórios.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  const existente = await prisma.credencial.findUnique({ where: { email } });
  if (existente) {
    console.log(`Já existe um usuário com o email ${email}. Nada a fazer.`);
    await prisma.$disconnect();
    return;
  }

  const senhaHash = await argon2.hash(senha);
  const user = await prisma.user.create({
    data: {
      nome: 'Admin',
      role: 'ADMIN',
      credencial: { create: { email, senha: senhaHash } },
    },
  });

  console.log(`Admin inicial criado: ${user.id} (${email})`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
