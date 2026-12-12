import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { jwtExpiresInSeconds } from './jwt-expiration.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, senha: string) {
    const credencial = await this.prisma.credencial.findUnique({
      where: { email },
      include: { user: true },
    });

    if (!credencial) {
      throw new UnauthorizedException('Email ou senha inválidos.');
    }

    const senhaValida = await argon2.verify(credencial.senha, senha);
    if (!senhaValida) {
      throw new UnauthorizedException('Email ou senha inválidos.');
    }

    const token = await this.jwtService.signAsync({
      userId: credencial.user.id,
      role: credencial.user.role,
    });

    const expiresAt = new Date(Date.now() + jwtExpiresInSeconds() * 1000);

    await this.prisma.sessao.create({
      data: {
        userId: credencial.user.id,
        token,
        expiresAt,
      },
    });

    return { token };
  }

  async logout(token: string) {
    await this.prisma.sessao.update({
      where: { token },
      data: { deletedAt: new Date() },
    });
  }
}
