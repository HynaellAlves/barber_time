import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PerfilService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const [perfis, catalogo] = await Promise.all([
      this.prisma.perfil.findMany({
        include: {
          permissoes: {
            where: { deletedAt: null },
            select: { permissao: { select: { id: true, chave: true } } },
          },
        },
      }),
      this.prisma.permissao.findMany({
        select: { id: true, chave: true, descricao: true },
      }),
    ]);

    return { perfis, catalogo };
  }

  async atribuir(perfilId: string, permissaoId: string) {
    return this.prisma.perfilPermissao.upsert({
      where: { perfilId_permissaoId: { perfilId, permissaoId } },
      update: { deletedAt: null },
      create: { perfilId, permissaoId },
    });
  }

  create(data: { nome: string; descricao: string }) {
    const role = data.nome.trim().toUpperCase().replace(/\s+/g, '_');

    return this.prisma.perfil.create({
      data: { role, descricao: data.descricao },
    });
  }

  async revogar(perfilId: string, permissaoId: string) {
    return this.prisma.perfilPermissao.update({
      where: { perfilId_permissaoId: { perfilId, permissaoId } },
      data: { deletedAt: new Date() },
    });
  }
}
