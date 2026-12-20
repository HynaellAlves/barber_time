import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACTION_BY_METHOD: Record<string, string> = {
  POST: 'create',
  GET: 'read',
  PATCH: 'edit',
  DELETE: 'delete',
};

@Injectable()
export class BarbershopPermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const action = ACTION_BY_METHOD[request.method];
    const key = `barbershops.${action}`;

    if (!action || !request.user?.permissions?.includes(key)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
