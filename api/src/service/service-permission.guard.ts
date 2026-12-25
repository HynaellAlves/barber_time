import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACTION_BY_METHOD: Record<string, string> = {
  POST: 'create',
  GET: 'read',
  PATCH: 'edit',
  DELETE: 'delete',
};

@Injectable()
export class ServicePermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const action = ACTION_BY_METHOD[request.method];

    const permissions: string[] = request.user?.permissions ?? [];
    const allowed = action
      ? permissions.includes(`services.${action}all`) || permissions.includes(`services.${action}own`)
      : false;

    if (!allowed) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
