import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

const ACTION_BY_METHOD: Record<string, string> = {
  GET: 'read',
  PATCH: 'edit',
};

@Injectable()
export class WorkSchedulePermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const action = ACTION_BY_METHOD[request.method];

    const permissions: string[] = request.user?.permissions ?? [];
    const allowed = action
      ? permissions.includes(`schedules.${action}all`) || permissions.includes(`schedules.${action}own`)
      : false;

    if (!allowed) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
