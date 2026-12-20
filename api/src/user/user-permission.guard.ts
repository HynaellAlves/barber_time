import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACTION_BY_METHOD: Record<string, string> = {
  POST: 'create',
  GET: 'read',
  PATCH: 'edit',
};

@Injectable()
export class UserPermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const url: string = request.route?.path ?? request.url;

    const action =
      request.method === 'POST' && /\/(deactivate|reactivate)$/.test(url)
        ? 'deactivate'
        : ACTION_BY_METHOD[request.method];
    const key = `users.${action}`;

    if (!action || !request.user?.permissions?.includes(key)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
