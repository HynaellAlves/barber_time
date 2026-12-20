import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditPermissionGuard } from './audit-permission.guard.js';
import { AuditService } from './audit.service.js';

type RequestWithUser = { user: { permissions: string[] } };

@Controller('audit')
@UseGuards(JwtAuthGuard, AuditPermissionGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(
    @Req() req: RequestWithUser,
    @Query('entity') entity?: string,
    @Query('userEmail') userEmail?: string,
  ) {
    return this.auditService.findAll({ entity, userEmail }, req.user.permissions);
  }
}
