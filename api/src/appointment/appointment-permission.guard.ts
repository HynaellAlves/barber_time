import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AppointmentPermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const permissions: string[] = request.user?.permissions ?? [];

    if (!permissions.includes('schedule.read') && !permissions.includes('appointments.read')) {
      throw new ForbiddenException('Permissão insuficiente.');
    }

    return true;
  }
}
