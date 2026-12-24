import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACTION_BY_METHOD: Record<string, string> = {
  POST: 'create',
  GET: 'read',
  PATCH: 'edit',
};

@Injectable()
export class ServicePermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const url: string = request.route?.path ?? request.url;

    const action =
      request.method === 'POST' && /\/(deactivate|reactivate)$/.test(url)
        ? 'edit'
        : ACTION_BY_METHOD[request.method];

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
