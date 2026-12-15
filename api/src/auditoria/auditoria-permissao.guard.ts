import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AuditoriaPermissaoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    if (!request.user?.permissoes?.includes('auditoria.ler')) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
