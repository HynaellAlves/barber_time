import { Body, Controller, Delete, Param, Patch, Post, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { ServicePermissionGuard } from './service-permission.guard.js';
import { ServiceService } from './service.service.js';

type RequestWithUser = { user: { userId: string; permissions: string[] } };

interface CreateServiceBody {
  barbershopId: string;
  name: string;
  durationMinutes: number;
  price: number;
}

interface UpdateServiceBody {
  name?: string;
  durationMinutes?: number;
  price?: number;
}

interface UpdateServiceStatusBody {
  active: boolean;
}

@Controller('services')
@UseGuards(JwtAuthGuard, ServicePermissionGuard)
export class ServiceController {
  constructor(
    private readonly serviceService: ServiceService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  async create(@Body() body: CreateServiceBody, @Req() req: RequestWithUser) {
    const result = await this.serviceService.create(body, req.user.permissions, req.user.userId);
    await this.auditService.recordService(req.user.userId, 'CREATE', result, req.user.permissions);
    return result;
  }

  @Get()
  findAll(@Req() req: RequestWithUser) {
    return this.serviceService.findAll(req.user.permissions, req.user.userId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() body: UpdateServiceBody,
    @Req() req: RequestWithUser,
  ) {
    const result = await this.serviceService.update(id, body, req.user.permissions, req.user.userId);
    await this.auditService.recordService(req.user.userId, 'EDIT', result, req.user.permissions);
    return result;
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateServiceStatusBody,
    @Req() req: RequestWithUser,
  ) {
    const result = body.active
      ? await this.serviceService.reactivate(id, req.user.permissions, req.user.userId)
      : await this.serviceService.deactivate(id, req.user.permissions, req.user.userId);
    await this.auditService.recordService(
      req.user.userId,
      body.active ? 'REACTIVATE' : 'DEACTIVATE',
      result,
      req.user.permissions,
    );
    return result;
  }

  @Delete(':id')
  async hardDelete(@Param('id') id: string, @Req() req: RequestWithUser) {
    const result = await this.serviceService.hardDelete(id, req.user.permissions, req.user.userId);
    await this.auditService.recordService(req.user.userId, 'DELETE', result, req.user.permissions);
    return result;
  }
}
