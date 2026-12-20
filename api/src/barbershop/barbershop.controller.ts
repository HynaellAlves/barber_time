import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { BarbershopPermissionGuard } from './barbershop-permission.guard.js';
import { BarbershopService } from './barbershop.service.js';

type RequestWithUser = { user: { userId: string; permissions: string[] } };

@Controller('barbershops')
@UseGuards(JwtAuthGuard, BarbershopPermissionGuard)
export class BarbershopController {
  constructor(
    private readonly barbershopService: BarbershopService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  async create(@Body() body: { name: string }, @Req() req: RequestWithUser) {
    const result = await this.barbershopService.create(body, req.user.permissions);
    await this.auditService.recordBarbershop(
      req.user.userId,
      'CREATE',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Get()
  findAll(@Req() req: RequestWithUser) {
    return this.barbershopService.findAll(req.user.permissions);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { name: string },
    @Req() req: RequestWithUser,
  ) {
    const result = await this.barbershopService.update(id, body, req.user.permissions);
    await this.auditService.recordBarbershop(
      req.user.userId,
      'EDIT',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: RequestWithUser) {
    const result = await this.barbershopService.remove(id, req.user.permissions);
    await this.auditService.recordBarbershop(
      req.user.userId,
      'DELETE',
      result,
      req.user.permissions,
    );
    return result;
  }
}
