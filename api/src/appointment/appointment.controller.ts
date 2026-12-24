import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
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

@Controller('appointments')
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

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
}
