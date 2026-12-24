import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { jwtExpiresInSeconds } from './jwt-expiration.js';
import { withAuthContext } from './with-auth-context.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const credential = await this.prisma.credential.findUnique({
      where: { email },
      include: { user: true },
    });

    if (!credential) {
      throw new UnauthorizedException('Email ou password inválidos.');
    }

    const validPassword = await argon2.verify(credential.password, password);
    if (!validPassword) {
      throw new UnauthorizedException('Email ou password inválidos.');
    }

    if (credential.user.deactivatedAt) {
      throw new UnauthorizedException('Usuário desativado.');
    }

    const token = await this.jwtService.signAsync({
      userId: credential.user.id,
      role: credential.user.role,
    });

    const expiresAt = new Date(Date.now() + jwtExpiresInSeconds() * 1000);

    await this.prisma.session.create({
      data: {
        userId: credential.user.id,
        token,
        expiresAt,
      },
    });

    return { token };
  }

  async logout(token: string) {
    await this.prisma.session.update({
      where: { token },
      data: { deletedAt: new Date() },
    });
  }

  async me(userId: string, permissions: string[]) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { credential: true },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const barbershopLinks = await withAuthContext(this.prisma, userId, (tx) =>
      tx.barbershopUser.findMany({
        where: { userId },
        select: { barbershopId: true },
      }),
    );

    return {
      name: user.name,
      email: user.credential?.email,
      role: user.role,
      permissions,
      barbershopLinks,
    };
  }
}
