import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { BarbershopModule } from './barbershop/barbershop.module.js';
import { UserModule } from './user/user.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AppointmentModule } from './appointment/appointment.module.js';
import { ServiceModule } from './service/service.module.js';
import { WorkScheduleModule } from './work-schedule/work-schedule.module.js';
import { PublicBookingModule } from './public-booking/public-booking.module.js';

@Module({
  imports: [
    PrismaModule,
    BarbershopModule,
    UserModule,
    AuthModule,
    ProfileModule,
    AuditModule,
    AppointmentModule,
    ServiceModule,
    WorkScheduleModule,
    PublicBookingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
