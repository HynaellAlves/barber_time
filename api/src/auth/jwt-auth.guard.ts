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

      const session = await this.prisma.db.orm.public.Session.where({ token }).first();
      if (!session || session.deletedAt) {
        throw new UnauthorizedException('Sessão inválida ou encerrada.');
      }

      if (session.expiresAt < new Date()) {
        await this.prisma.db.orm.public.Session.where({ token }).updateFirst({ deletedAt: new Date() });
        throw new UnauthorizedException('Sessão expirada.');
      }

      const user = await this.prisma.db.orm.public.User.where({ id: payload.userId })
        .select('deactivatedAt')
        .first();

      if (!user || user.deactivatedAt) {
        await this.prisma.db.orm.public.Session.where({ token }).updateFirst({ deletedAt: new Date() });
        throw new UnauthorizedException('Usuário desativado.');
      }

      const profile = await this.prisma.db.orm.public.Profile.where({ role: payload.role })
        .include('profilePermissions', (p) =>
          p
            .where({ deletedAt: null })
            .include('permission', (pm) => pm.select('key')),
        )
        .first();

      const permissions =
        profile && !profile.deactivatedAt
          ? profile.profilePermissions.flatMap((p) => (p.permission ? [p.permission.key] : []))
          : [];

      request.user = { ...payload, permissions };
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
