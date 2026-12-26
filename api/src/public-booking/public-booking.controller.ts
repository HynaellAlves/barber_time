import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import type { Weekday } from '../prisma/types.js';
import { PublicBookingService } from './public-booking.service.js';

@Controller('public-booking')
export class PublicBookingController {
  constructor(private readonly publicBookingService: PublicBookingService) {}

  @Get('barbershops')
  findBarbershops() {
    return this.publicBookingService.findBarbershops();
  }

  @Get('barbershops/:id/barbers')
  findBarbers(@Param('id') id: string) {
    return this.publicBookingService.findBarbers(id);
  }

  @Get('barbers/:barberId/services')
  findServices(@Param('barberId') barberId: string) {
    return this.publicBookingService.findServices(barberId);
  }

  @Get('barbershops/:id/barbers/:barberId/availability')
  findAvailability(
    @Param('id') id: string,
    @Param('barberId') barberId: string,
    @Query('date') date: string,
    @Query('weekday') weekday: string,
    @Query('durationMinutes') durationMinutes: string,
    @Query('excludeAppointmentId') excludeAppointmentId?: string,
  ) {
    if (!date || !weekday || !durationMinutes) {
      throw new BadRequestException('date, weekday e durationMinutes são obrigatórios.');
    }
    return this.publicBookingService.findAvailability(
      id,
      barberId,
      date,
      weekday as Weekday,
      Number(durationMinutes),
      excludeAppointmentId,
    );
  }
}
