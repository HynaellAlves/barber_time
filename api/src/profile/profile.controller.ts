import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { ProfilePermissionGuard } from './profile-permission.guard.js';
import { ProfileService } from './profile.service.js';

type RequestWithUser = { user: { userId: string; permissions: string[] } };

@Controller('profiles')
@UseGuards(JwtAuthGuard, ProfilePermissionGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  findAll() {
    return this.profileService.findAll();
  }

  @Post()
  async create(@Body() body: { name: string; description: string }, @Req() req: RequestWithUser) {
    const result = await this.profileService.create(body);
    await this.auditService.recordProfile(
      req.user.userId,
      'CREATE',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Post(':id/permissions')
  async assign(
    @Param('id') id: string,
    @Body() body: { permissionId: string },
    @Req() req: RequestWithUser,
  ) {
    const result = await this.profileService.assign(id, body.permissionId);
    await this.auditService.recordProfilePermission(
      req.user.userId,
      'ASSIGN_PERMISSION',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Delete(':id/permissions/:permissionId')
  async revoke(
    @Param('id') id: string,
    @Param('permissionId') permissionId: string,
    @Req() req: RequestWithUser,
  ) {
    const result = await this.profileService.revoke(id, permissionId);
    await this.auditService.recordProfilePermission(
      req.user.userId,
      'REVOKE_PERMISSION',
      result,
      req.user.permissions,
    );
    return result;
  }
}
