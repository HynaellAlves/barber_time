import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AuditPermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    if (!request.user?.permissions?.includes('audit.read')) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
