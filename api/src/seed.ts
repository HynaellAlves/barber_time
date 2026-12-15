import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient } from './generated/prisma/client.js';

try {
  process.loadEnvFile('.env');
} catch {
  // .env é opcional (ex: variáveis já definidas pelo ambiente de deploy)
}

const CATALOGO_PERMISSOES = [
  { chave: 'usuarios.criar', descricao: 'Criar usuários.' },
  { chave: 'usuarios.ler', descricao: 'Listar usuários.' },
  { chave: 'usuarios.editar', descricao: 'Editar usuários.' },
  { chave: 'usuarios.desativar', descricao: 'Desativar usuários.' },
  { chave: 'barbearias.criar', descricao: 'Criar barbearias.' },
  { chave: 'barbearias.ler', descricao: 'Listar barbearias.' },
  { chave: 'barbearias.editar', descricao: 'Editar barbearias.' },
  { chave: 'barbearias.excluir', descricao: 'Excluir barbearias.' },
  { chave: 'perfis.ler', descricao: 'Listar perfis e suas permissões.' },
  { chave: 'perfis.criar', descricao: 'Criar perfis de acesso.' },
  { chave: 'perfis.editar', descricao: 'Atribuir/revogar permissões de um perfil.' },
  { chave: 'auditoria.ler', descricao: 'Consultar o histórico de auditoria.' },
];

const CATALOGO_PERFIS = [
  { role: 'ADMIN' as const, descricao: 'Administrador do sistema.' },
  { role: 'BARBEIRO' as const, descricao: 'Barbeiro.' },
];

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const senha = process.env.SEED_ADMIN_SENHA;

  if (!email || !senha) {
    throw new Error('SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA são obrigatórios.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  for (const permissao of CATALOGO_PERMISSOES) {
    await prisma.permissao.upsert({
      where: { chave: permissao.chave },
      update: { descricao: permissao.descricao },
      create: permissao,
    });
  }

  for (const perfil of CATALOGO_PERFIS) {
    await prisma.perfil.upsert({
      where: { role: perfil.role },
      update: { descricao: perfil.descricao },
      create: perfil,
    });
  }

  const user = await prisma.user.findFirst({
    where: { credencial: { email } },
  });

  if (!user) {
    const senhaHash = await argon2.hash(senha);
    const novoUser = await prisma.user.create({
      data: {
        nome: 'Admin',
        role: 'ADMIN',
        credencial: { create: { email, senha: senhaHash } },
      },
    });
    console.log(`Admin inicial criado: ${novoUser.id} (${email})`);
  } else {
    console.log(`Já existe um usuário com o email ${email}.`);
  }

  const perfilAdmin = await prisma.perfil.findUniqueOrThrow({ where: { role: 'ADMIN' } });
  const permissoes = await prisma.permissao.findMany();
  for (const permissao of permissoes) {
    await prisma.perfilPermissao.upsert({
      where: { perfilId_permissaoId: { perfilId: perfilAdmin.id, permissaoId: permissao.id } },
      update: {},
      create: { perfilId: perfilAdmin.id, permissaoId: permissao.id },
    });
  }

  console.log('Permissões do catálogo garantidas para o perfil ADMIN.');
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
