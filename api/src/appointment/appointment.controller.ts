import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { AppointmentPermissionGuard } from './appointment-permission.guard.js';
import { AppointmentService } from './appointment.service.js';

type RequestWithUser = { user: { userId: string; permissions: string[] } };

interface CreateAppointmentBody {
  barbershopId: string;
  barberId: string;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  serviceIds: string[];
}

interface UpdateAppointmentBody {
  startAt?: string;
  endAt?: string;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
}

@Controller('appointments')
export class AppointmentController {
  constructor(
    private readonly appointmentService: AppointmentService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  create(@Body() body: CreateAppointmentBody) {
    return this.appointmentService.create(body);
  }

  @Get('lookup/:code')
  findByLookupCode(@Param('code') code: string) {
    return this.appointmentService.findByLookupCode(code);
  }

  @Get()
  @UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
  findAll(@Req() req: RequestWithUser) {
    return this.appointmentService.findAll(req.user.permissions, req.user.userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
  async update(
    @Param('id') id: string,
    @Body() body: UpdateAppointmentBody,
    @Req() req: RequestWithUser,
  ) {
    const result = await this.appointmentService.update(id, body, req.user.permissions, req.user.userId);
    await this.auditService.recordAppointment(req.user.userId, 'EDIT', result, req.user.permissions);
    return result;
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AppointmentPermissionGuard)
  async hardDelete(@Param('id') id: string, @Req() req: RequestWithUser) {
    const result = await this.appointmentService.hardDelete(
      id,
      req.user.permissions,
      req.user.userId,
    );
    await this.auditService.recordAppointment(req.user.userId, 'DELETE', result, req.user.permissions);
    return result;
  }
}
