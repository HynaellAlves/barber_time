import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { jwtExpiresInSeconds } from './jwt-expiration.js';

const TOLERANCIA_CLOCK_SKEW_SEGUNDOS = 60;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Token não informado.');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);

      const vidaMaximaSegundos = jwtExpiresInSeconds() + TOLERANCIA_CLOCK_SKEW_SEGUNDOS;
      if (typeof payload.iat === 'number' && typeof payload.exp === 'number') {
        if (payload.exp - payload.iat > vidaMaximaSegundos) {
          throw new UnauthorizedException('Token inválido ou expirado.');
        }
      }

      const sessao = await this.prisma.sessao.findUnique({ where: { token } });
      if (!sessao || sessao.deletedAt) {
        throw new UnauthorizedException('Sessão inválida ou encerrada.');
      }

      if (sessao.expiresAt < new Date()) {
        await this.prisma.sessao.update({
          where: { token },
          data: { deletedAt: new Date() },
        });
        throw new UnauthorizedException('Sessão expirada.');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.userId },
        select: { desactiveAt: true },
      });

      if (!user || user.desactiveAt) {
        await this.prisma.sessao.update({
          where: { token },
          data: { deletedAt: new Date() },
        });
        throw new UnauthorizedException('Usuário desativado.');
      }

      const perfil = await this.prisma.perfil.findUnique({
        where: { role: payload.role },
        include: {
          permissoes: {
            where: { deletedAt: null },
            select: { permissao: { select: { chave: true } } },
          },
        },
      });

      const permissoes =
        perfil && !perfil.desactiveAt
          ? perfil.permissoes.map((p) => p.permissao.chave)
          : [];

      request.user = { ...payload, permissoes };
      request.token = token;
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Token inválido ou expirado.');
    }
  }

  private extractToken(request: { headers: Record<string, string | undefined> }): string | undefined {
    const authHeader = request.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) {
      return undefined;
    }
    return authHeader.slice('Bearer '.length);
  }
}
