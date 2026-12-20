import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class ProfilePermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const url: string = request.route?.path ?? request.url;

    let action: string | undefined;
    if (request.method === 'GET') {
      action = 'read';
    } else if (/\/permissions/.test(url)) {
      action = 'edit';
    } else if (request.method === 'POST') {
      action = 'create';
    }

    const key = `profiles.${action}`;

    if (!action || !request.user?.permissions?.includes(key)) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
