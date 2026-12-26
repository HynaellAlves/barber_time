import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AppointmentPermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const permissions: string[] = request.user?.permissions ?? [];

    if (request.method === 'DELETE') {
      if (
        !permissions.includes('appointments.deleteall') &&
        !permissions.includes('appointments.deleteown')
      ) {
        throw new ForbiddenException('Permissão insuficiente.');
      }
      return true;
    }

    if (request.method === 'PATCH') {
      if (
        !permissions.includes('appointments.editall') &&
        !permissions.includes('appointments.editown')
      ) {
        throw new ForbiddenException('Permissão insuficiente.');
      }
      return true;
    }

    if (!permissions.includes('schedule.read') && !permissions.includes('appointments.read')) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
