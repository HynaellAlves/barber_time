import { BadRequestException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { Role } from '../generated/prisma/enums.js';

interface CreateUserInput {
  nome: string;
  role: Role;
  email: string;
  senha: string;
  barbeariaId?: string;
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserInput) {
    if (data.role === 'BARBEIRO' && !data.barbeariaId) {
      throw new BadRequestException('barbeariaId é obrigatório para usuários do tipo BARBEIRO.');
    }

    if (data.role === 'ADMIN' && data.barbeariaId) {
      throw new BadRequestException('Usuários ADMIN não podem ser vinculados a uma barbearia.');
    }

    if (data.role === 'BARBEIRO' && data.barbeariaId) {
      const barbearia = await this.prisma.barbearia.findUnique({
        where: { id: data.barbeariaId },
      });

      if (!barbearia) {
        throw new BadRequestException('Barbearia informada não existe.');
      }
    }

    const senhaHash = await argon2.hash(data.senha);

    return this.prisma.$transaction(async (tx) => {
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
        credencial: { select: { email: true } },
        barbeariaVinculos: { select: { barbeariaId: true } },
      },
    });
  }
}
