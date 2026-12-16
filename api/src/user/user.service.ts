import { BadRequestException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { comPermissoes } from '../prisma/com-permissoes.js';

interface CreateUserInput {
  nome: string;
  role: string;
  email: string;
  senha: string;
  barbeariaId?: string;
}

interface UpdateUserInput {
  nome?: string;
  email?: string;
  role?: string;
  barbeariaId?: string;
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserInput, permissoes: string[]) {
    if (data.role === 'BARBEIRO' && !data.barbeariaId) {
      throw new BadRequestException('barbeariaId é obrigatório para usuários do tipo BARBEIRO.');
    }

    if (data.role === 'ADMIN' && data.barbeariaId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbearia.');
    }

    const senhaHash = await argon2.hash(data.senha);

    return comPermissoes(this.prisma, permissoes, async (tx) => {
      if (data.role === 'BARBEIRO' && data.barbeariaId) {
        const barbearia = await tx.barbearia.findUnique({
          where: { id: data.barbeariaId },
        });

        if (!barbearia) {
          throw new BadRequestException('Barbearia informada não existe.');
        }
      }

      const user = await tx.user.create({
        data: {
          nome: data.nome,
          role: data.role,
          credencial: {
            create: {
              email: data.email,
              senha: senhaHash,
            },
          },
        },
      });

      if (data.role === 'BARBEIRO' && data.barbeariaId) {
        await tx.barbeariaUsuario.create({
          data: {
            userId: user.id,
            barbeariaId: data.barbeariaId,
          },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          id: true,
          nome: true,
          role: true,
          createdAt: true,
          credencial: { select: { email: true } },
          barbeariaVinculos: { select: { barbeariaId: true } },
        },
      });
    });
  }

  findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        nome: true,
        role: true,
        createdAt: true,
        desactiveAt: true,
        credencial: { select: { email: true } },
        barbeariaVinculos: { select: { barbeariaId: true } },
      },
    });
  }

  async update(id: string, data: UpdateUserInput, permissoes: string[]) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { barbeariaVinculos: true },
    });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    const roleFinal = data.role ?? user.role;
    const temVinculoExistente = user.barbeariaVinculos.length > 0;

    if (roleFinal === 'ADMIN' && data.barbeariaId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbearia.');
    }

    if (roleFinal === 'BARBEIRO' && !data.barbeariaId && !temVinculoExistente) {
      throw new BadRequestException('barbeariaId é obrigatório para usuários do tipo BARBEIRO.');
    }

    if (data.barbeariaId && roleFinal !== 'BARBEIRO') {
      throw new BadRequestException('Apenas usuários BARBEIRO podem ser vinculados a uma barbearia.');
    }

    return comPermissoes(this.prisma, permissoes, async (tx) => {
      if (data.barbeariaId) {
        const barbearia = await tx.barbearia.findUnique({
          where: { id: data.barbeariaId },
        });

        if (!barbearia) {
          throw new BadRequestException('Barbearia informada não existe.');
        }
      }

      if (data.nome || data.email || data.role) {
        await tx.user.update({
          where: { id },
          data: {
            ...(data.nome ? { nome: data.nome } : {}),
            ...(data.role ? { role: data.role } : {}),
            ...(data.email
              ? { credencial: { update: { email: data.email } } }
              : {}),
          },
        });
      }

      if (data.role && roleFinal !== 'BARBEIRO') {
        await tx.barbeariaUsuario.deleteMany({ where: { userId: id } });
      }

      if (data.barbeariaId) {
        await tx.barbeariaUsuario.upsert({
          where: { barbeariaId_userId: { barbeariaId: data.barbeariaId, userId: id } },
          update: {},
          create: { barbeariaId: data.barbeariaId, userId: id },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          nome: true,
          role: true,
          createdAt: true,
          desactiveAt: true,
          credencial: { select: { email: true } },
          barbeariaVinculos: { select: { barbeariaId: true } },
        },
      });
    });
  }

  async desativar(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    const usuarioDesativado = await this.prisma.user.update({
      where: { id },
      data: { desactiveAt: new Date() },
      select: {
        id: true,
        nome: true,
        role: true,
        createdAt: true,
        desactiveAt: true,
        credencial: { select: { email: true } },
        barbeariaVinculos: { select: { barbeariaId: true } },
      },
    });

    const sessaoMaisRecente = await this.prisma.sessao.findFirst({
      where: { userId: id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (sessaoMaisRecente) {
      await this.prisma.sessao.update({
        where: { id: sessaoMaisRecente.id },
        data: { deletedAt: new Date() },
      });
    }

    return usuarioDesativado;
  }

  async reativar(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    return this.prisma.user.update({
      where: { id },
      data: { desactiveAt: null },
      select: {
        id: true,
        nome: true,
        role: true,
        createdAt: true,
        desactiveAt: true,
        credencial: { select: { email: true } },
        barbeariaVinculos: { select: { barbeariaId: true } },
      },
    });
  }
}
